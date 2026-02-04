import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  BadRequestException,
  UploadedFile,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ChatsService } from './chats.service';
import { CreateChatDto, CreateMessageDto } from './dto/create-chat.dto';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser, RequireFeature, FeatureAccessGuard, FEATURE_KEYS } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { BlockUserDto } from './dto/block-user.dto';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { unlink } from 'fs/promises';

@Controller('chats')
@ApiTags('Chats')
@ApiBearerAuth()
@UseGuards(AuthGuard(), FeatureAccessGuard)
export class ChatsController {
  constructor(
    private readonly chatsService: ChatsService,
    private readonly imageModerationService: ImageModerationService,
  ) { }

  @Post()
  @RequireFeature(FEATURE_KEYS.INTROS)
  @ApiOperation({
    summary: 'Create a new chat',
    description:
      'Create a new chat with another user. Requires the Introductions feature and counts against the user introduction limit.',
  })
  @ApiBody({ type: CreateChatDto })
  @ApiResponse({
    status: 201,
    description: 'Chat created successfully',
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden - Introduction limit reached or feature not available',
  })
  @ApiResponse({
    status: 404,
    description: 'Target user not found',
  })
  create(@GetUser() user: User, @Body() body: CreateChatDto) {
    return this.chatsService.createChat(user, body);
  }


  @Get()
  @ApiOperation({
    summary: 'Get all user chats',
    description: 'Get all chats for the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'Chats retrieved successfully',
  })
  async getChats(@GetUser() user: User) {
    return this.chatsService.getChats(user.id);
  }

  @Post(':chatId/messages')
  @RequireFeature(FEATURE_KEYS.INTROS)
  @ApiOperation({
    summary: 'Send a message',
    description:
      'Send a text or image message in a chat. For new chats (first message), requires the Introductions feature and counts against the limit. Subsequent messages in existing chats are unlimited.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiParam({
    name: 'chatId',
    type: Number,
    description: 'Chat ID',
    example: 1,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'Message text content',
          example: 'Hello!',
        },
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file (optional, max 150MB)',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Message sent successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Either content or file must be provided',
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden - Introduction limit reached for new chats or user is blocked',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat, sender, or recipient not found',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './public/chats',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException('Only image files are allowed'),
            false,
          );
        }
        cb(null, true);
      },
      limits: { fileSize: 150 * 1024 * 1024 }, // 150MB limit
    }),
  )
  @ApiConsumes('multipart/form-data')
  async sendMessage(
    @GetUser() user: User,
    @Param('chatId', ParseIntPipe) chatId: number,
    @Body() body: CreateMessageDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file) {
      try {
        await this.imageModerationService.validateImageSafety(file.path);
      } catch (err) {
        await unlink(file.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });

        throw err;
      }
    }
    return this.chatsService.sendMessage(chatId, user.id, body, file);
  }

  @Delete('/message/:messageId')
  @ApiOperation({
    summary: 'Delete a specific message',
    description: 'Delete a specific message from a chat',
  })
  @ApiParam({
    name: 'messageId',
    type: Number,
    description: 'Message ID to delete',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Message deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Message not found',
  })
  async deleteMessage(
    @GetUser() user: User,
    @Param('messageId', ParseIntPipe) messageId: number,
  ) {
    return this.chatsService.deleteSpecificChat(user.id, messageId);
  }

  @Get(':chatId/messages')
  @RequireFeature(FEATURE_KEYS.INTROS, { allowOnLimitReached: true })
  @ApiOperation({
    summary: 'Get chat messages',
    description:
      'Get all messages for a specific chat. Accessible even if introduction limit is reached.',
  })
  @ApiParam({
    name: 'chatId',
    type: Number,
    description: 'Chat ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Messages retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat not found',
  })
  async getMessages(
    @GetUser() user: User,
    @Param('chatId', ParseIntPipe) chatId: number,
  ) {
    return this.chatsService.getMessages(user.id, chatId);
  }

  @Patch('/messages/:messageId/read')
  @RequireFeature(FEATURE_KEYS.READ_RECEIPTS)
  @ApiOperation({
    summary: 'Mark message as read',
    description:
      'Mark a message as read. Requires the Read Receipts subscription feature.',
  })
  @ApiParam({
    name: 'messageId',
    type: Number,
    description: 'Message ID to mark as read',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Message marked as read successfully',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Read Receipts feature not available',
  })
  @ApiResponse({
    status: 404,
    description: 'Message not found',
  })
  async markMessageAsRead(@Param('messageId', ParseIntPipe) messageId: number) {
    return this.chatsService.markMessageAsRead(messageId);
  }

  @Delete(':chatId/clear')
  @ApiOperation({
    summary: 'Clear chat messages',
    description: 'Clear all messages from a chat without deleting the chat itself',
  })
  @ApiParam({
    name: 'chatId',
    type: Number,
    description: 'Chat ID to clear',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Chat cleared successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat not found',
  })
  async clearChat(
    @GetUser() user: User,
    @Param('chatId', ParseIntPipe) chatId: number,
  ) {
    return this.chatsService.clearChat(user.id, chatId);
  }

  @Delete(':chatId/delete')
  @ApiOperation({
    summary: 'Delete a chat',
    description: 'Permanently delete a chat and all its messages',
  })
  @ApiParam({
    name: 'chatId',
    type: Number,
    description: 'Chat ID to delete',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Chat deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat not found',
  })
  async deleteChat(
    @GetUser() user: User,
    @Param('chatId', ParseIntPipe) chatId: number,
  ) {
    return this.chatsService.deleteChat(user.id, chatId);
  }

  @Post('block')
  @ApiOperation({
    summary: 'Block a user',
    description: 'Block a user to prevent them from sending messages',
  })
  @ApiBody({ type: BlockUserDto })
  @ApiResponse({
    status: 201,
    description: 'User blocked successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User to block not found',
  })
  async blockUser(@GetUser() user: User, @Body() body: BlockUserDto) {
    return this.chatsService.blockUser(user, body.blockedUserId);
  }

  @Get('blocked-users')
  @ApiOperation({
    summary: 'Get all blocked users',
    description: 'Get all users that has blocked',
  })
  @ApiResponse({
    status: 200,
    description: 'Blocked users retrieved successfully',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Filter blocked users by username or display name',
    type: String,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    type: Number,
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of records per page',
    type: Number,
    example: 10,
  })
  async getAllBlockedUsers(@GetUser() user: User, 
  @Query('search') search?: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,) {
    const blockedUserList = await this.chatsService.getAllBlockedUsers(user.id, {search, page, limit});
    console.log('Blocked Users:', blockedUserList);
    return blockedUserList;
  }


  @Delete(':blockedUserId')
  @ApiOperation({
    summary: 'Unblock a user',
    description: 'Unblock a previously blocked user',
  })
  @ApiParam({
    name: 'blockedUserId',
    type: Number,
    description: 'User ID to unblock',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'User unblocked successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Blocked user not found',
  })
  unblockUser(
    @GetUser() user: User,
    @Param('blockedUserId', ParseIntPipe) blockedUserId: number,
  ) {
    return this.chatsService.unblockUser(user, blockedUserId);
  }


}
