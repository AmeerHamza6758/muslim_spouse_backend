import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatMessage } from './entities/chat-message.entity';

@Injectable()
export class ChatHelperService {
  constructor(
    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,
  ) {}

  async isFirstMessageInChat(chatId: number): Promise<boolean> {
    const existingMessagesCount = await this.chatMessageRepository.count({
      where: { chat: { id: chatId } },
    });

    return existingMessagesCount === 0;
  }
}

