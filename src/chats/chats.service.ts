import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateChatDto, CreateMessageDto } from './dto/create-chat.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Chat } from './entities/chat.entity';
import { ChatMessage } from './entities/chat-message.entity';
import { Not, Repository, IsNull, ILike } from 'typeorm';
import { UsersService } from 'src/users/users.service';
import { User } from 'src/users/entities/user.entity';
import { Block } from './entities/block.entity';
import { NotificationsService } from 'src/notifications/notifications.service';
import { NOTIFICATION_TYPES, NotificationMessages, FEATURE_KEYS } from '@app/common';
import { SubscriptionsService } from 'src/subscriptions/subscriptions.service';
import { Feature } from 'src/subscriptions/entities/features.entity';

@Injectable()
export class ChatsService {
  constructor(
    @InjectRepository(Chat) private chatRepository: Repository<Chat>,
    @InjectRepository(Block)
    private readonly blockRepository: Repository<Block>,
    @InjectRepository(ChatMessage)
    private messageRepository: Repository<ChatMessage>,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    private readonly userService: UsersService,
    private readonly notificationService: NotificationsService,
    private readonly subscriptionsService: SubscriptionsService,
  ) { }

  async createChat(user: User, body: CreateChatDto) {
    const { recipientId } = body;
    if (user.id === recipientId) {
      throw new Error('Users cannot chat with themselves.');
    }

    let chat = await this.chatRepository.findOne({
      where: [
        { user1: { id: user.id }, user2: { id: recipientId } },
        { user1: { id: recipientId }, user2: { id: user.id } },
      ],
      relations: ['user1', 'user2'],
      select: {
        user1: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          profile_pic: true,
        },
        user2: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          profile_pic: true,
        },
      },
    });

    const isNewChat = !chat;

    if (!chat) {
      const user2 = await this.userService.findBy({
        where: { id: recipientId },
      });

      if (!user2) throw new NotFoundException('Recipient not found');

      chat = await this.chatRepository.save({
        user1: user,
        user2: user2,
      });
    }
    delete chat.user1.password;
    delete chat.user2.password;

    const isBlocked = await this.isBlocked(chat.user1.id, chat.user2.id);

    return { ...chat, isBlocked };
  }


  async getChats(userId: number) {
    const chats = await this.chatRepository.find({
      where: [{ user1: { id: userId } }, { user2: { id: userId } }],
      relations: ['user1', 'user2'],
      withDeleted: true,
      select: {
        user1: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          profile_pic: true,
          deleted_at: true,
        },
        user2: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          profile_pic: true,
          deleted_at: true,
        },
      },
    });

    const filteredChats = chats.filter(
      (chat) => !chat['cleared_for']?.includes(userId),
    );

    // Fetch last message and check if chat is blocked
    const chatsWithLastMessage = await Promise.all(
      filteredChats.map(async (chat) => {
        const otherUser = chat.user1.id === userId ? chat.user2 : chat.user1;

        // Check if the chat is blocked and who blocked whom
        const block = await this.blockRepository.findOne({
          where: [
            { blocker: { id: userId }, blockedUser: { id: otherUser.id } },
            { blocker: { id: otherUser.id }, blockedUser: { id: userId } },
          ],
          relations: ['blocker'],
        });
        const isBlocked = !!block;
        const isBlockedByMe = block ? block.blocker.id === userId : false;

        // Get last message (excluding cleared messages)
        const lastMessage = await this.messageRepository
          .createQueryBuilder('message')
          .leftJoinAndSelect('message.sender', 'sender')
          .where('message.chat_id = :chatId', { chatId: chat.id })
          .andWhere(`NOT (message.cleared_for @> :userId)`, {
            userId: `[${userId}]`,
          }) // Ensure userId is not in cleared_for
          .orderBy('message.created_at', 'DESC')
          .getOne();

        const lastMessageBelongsTo = lastMessage
          ? lastMessage.sender.id === userId
            ? 'sender'
            : 'receiver'
          : null;
        return {
          ...chat,
          lastMessage: lastMessage
            ? {
              lastMessage,
              ...(lastMessageBelongsTo ? { lastMessageBelongsTo } : {}),
            }
            : null,
          isBlocked,
          isBlockedByMe,
        };
      }),
    );

    return chatsWithLastMessage;
  }
  async sendMessage(
    chatId: number,
    senderId: number,
    body: CreateMessageDto,
    file?: Express.Multer.File,
  ) {
    const { content } = body;

    const chat = await this.chatRepository.findOne({
      where: { id: chatId },
      relations: ['user1', 'user2'],
    });
    if (!chat) throw new NotFoundException('Chat not found');

    const sender = await this.userService.findBy({ where: { id: senderId } });
    if (!sender) throw new NotFoundException('Sender not found');

    const recipient = chat.user1.id === sender.id ? chat.user2 : chat.user1;
    if (!recipient || recipient.deleted_at)
      throw new NotFoundException('Recipient not found');

    // Check if sender or recipient is blocked
    if (await this.isBlocked(sender.id, recipient.id)) {
      throw new ForbiddenException('You cannot send messages to this user.');
    }

    // Check if this is the first message in the chat (introduction)
    const existingMessagesCount = await this.messageRepository.count({
      where: { chat: { id: chatId } },
    });

    const isFirstMessage = existingMessagesCount === 0;

    if (!content && !file)
      throw new BadRequestException(
        'Either content or an image file is required',
      );

    const messageType = file ? 'image' : 'text';
    const fileUrl = file ? file.path : null;

    await this.chatRepository
      .createQueryBuilder()
      .update(Chat)
      .set({
        cleared_for: () => `'[]'::jsonb`,
      })
      .where('id = :chatId', { chatId })
      .execute();

    const savedMessage = await this.messageRepository.save({
      chat: { id: chatId },
      sender: { id: sender.id },
      content: content || null,
      fileUrl,
      message_type: messageType,
    } as any);

    if (recipient?.fcm_token) {
      await this.notificationService.pushNotification(
        recipient.fcm_token,
        recipient.id,
        NOTIFICATION_TYPES.MESSAGE,
        NotificationMessages.NEW_MESSAGE.title,
        NotificationMessages.NEW_MESSAGE.body(sender.name),
        sender.id,
        {
          type: NOTIFICATION_TYPES.MESSAGE,
          recipientId: recipient.id.toString(),
          senderId: sender.id.toString(),
          chatId: chatId.toString(),
          messageId: savedMessage.id.toString(),
        },
      );
    }

    // Track intros feature usage only for the first message (new chat/introduction)
    if (isFirstMessage) {
      try {
        const introsFeature = await this.featureRepository.findOne({
          where: { key: FEATURE_KEYS.INTROS },
        });

        if (introsFeature) {
          await this.subscriptionsService.trackFeatureUsage(sender, {
            feature_id: introsFeature.id,
            usage_count: 1,
            metadata: {
              chat_id: chatId,
              message_id: savedMessage.id,
              recipient_id: recipient.id,
            },
          });
        }
      } catch (error) {
        // Log error but don't fail the message send operation
        console.error('Failed to track intros feature usage:', error);
      }
    }

    return savedMessage;
  }
  async getMessages(userId: number, chatId: number) {
    return this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .where('message.chat_id = :chatId', { chatId })
      .andWhere(`NOT (message.cleared_for @> :userId)`, {
        userId: JSON.stringify([userId]),
      }) // Ensures userId is not in cleared_for array
      .orderBy('message.created_at', 'ASC')
      .select([
        'message',
        'sender.id',
        'sender.name',
        'sender.email',
        'sender.profile_pic',
      ])
      .getMany();
  }
  // **Mark Message as Read**
  async markMessageAsRead(messageId: number): Promise<ChatMessage> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
    });
    if (!message) throw new NotFoundException('Message not found');

    message.is_read = true;
    return await this.messageRepository.save(message);
  }
  async clearChat(userId: number, chatId: number) {
    await this.messageRepository
      .createQueryBuilder()
      .update(ChatMessage)
      .set({
        cleared_for: () =>
          `COALESCE(cleared_for, '[]'::jsonb) || to_jsonb(${userId})`,
      })
      .where('chat_id = :chatId', { chatId })
      .execute();
    return { message: 'Chat cleared successfully' };
  }

  async deleteChat(userId: number, chatId: number) {
    await this.messageRepository
      .createQueryBuilder()
      .update(ChatMessage)
      .set({
        cleared_for: () =>
          `COALESCE(cleared_for, '[]'::jsonb) || to_jsonb(${userId})`,
      })
      .where('chat_id = :chatId', { chatId })
      .execute();

    await this.chatRepository
      .createQueryBuilder()
      .update(Chat)
      .set({
        cleared_for: () =>
          `COALESCE(cleared_for, '[]'::jsonb) || to_jsonb(${userId})`,
      })
      .where('id = :chatId', { chatId })
      .execute();

    return { message: 'Chat deleted successfully' };
  }
  // ////////////////// block uers
  async blockUser(user: User, blockedUserId: number) {
    if (user.id === blockedUserId) {
      throw new ConflictException('You cannot block yourself.');
    }

    // Ensure the user to be blocked exists
    const blockedUser = await this.userService.findBy({
      where: { id: blockedUserId },
    });
    if (!blockedUser) throw new NotFoundException('User not found');
    // Check if the block already exists
    const existingBlock = await this.blockRepository.findOne({
      where: { blocker: { id: user.id }, blockedUser: { id: blockedUserId } },
    });

    if (existingBlock) throw new ConflictException('User is already blocked.');
    // Create and save the bblocklock
    return await this.blockRepository.save({
      blocker: user,
      blockedUser,
    });
  }


  async unblockUser(user: User, blockedUserId: number) {
    const block = await this.blockRepository.findOne({
      where: { blocker: { id: user.id }, blockedUser: { id: blockedUserId } },
    });
    if (!block) throw new NotFoundException('User is not blocked.');
    return await this.blockRepository.remove(block);
  }


  async isBlocked(userId: number, targetUserId: number): Promise<boolean> {
    const block = await this.blockRepository.findOne({
      where: [
        { blocker: { id: userId }, blockedUser: { id: targetUserId } },
        { blocker: { id: targetUserId }, blockedUser: { id: userId } },
      ],
    });

    return !!block;
  }
  // Delete Speific Chat
  async deleteSpecificChat(userId: number, messageId: number) {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['chat'],
    });

    if (!message || !message.chat)
      throw new NotFoundException('Chat not found');

    const chat = await this.chatRepository.findOne({
      where: { id: message.chat.id },
      relations: ['user1', 'user2'],
    });

    if (!chat) throw new NotFoundException('Chat not found');

    if (chat.user1.id !== userId && chat.user2.id !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this chat.',
      );
    }

    await this.messageRepository
      .createQueryBuilder()
      .update(ChatMessage)
      .set({
        cleared_for: () =>
          `COALESCE(cleared_for, '[]'::jsonb) || to_jsonb(${userId})`,
      })
      .where('id = :messageId', { messageId })
      .execute();

    return { message: 'Chat cleared for the user successfully' };
  }


  // Get all blocked users
  async getAllBlockedUsers(userId: number, options: { search?: string; page?: number; limit?: number }) {
    const { search, page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const whereCondition: any = {
      blocker: { id: userId },
    };

    if (search) {
      whereCondition.blockedUser = { name: ILike(`%${search}%`) };
    }

    const [blocks, total] = await this.blockRepository.findAndCount({
      where: whereCondition,
      relations: ['blockedUser'],
      order: { created_at: 'DESC' },
      take: limit,
      skip,
    });

    return {
      data: blocks.map((block) => ({
        id: block.id,
        blockedAt: block.created_at,
        user: {
          id: block.blockedUser.id,
          name: block.blockedUser.name,
          email: block.blockedUser.email,
          profile_pic: block.blockedUser.profile_pic,
        },
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
