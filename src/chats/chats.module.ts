import { Module, forwardRef } from '@nestjs/common';
import { ChatsService } from './chats.service';
import { ChatsController } from './chats.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chat } from './entities/chat.entity';
import { ChatMessage } from './entities/chat-message.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { Block } from './entities/block.entity';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { CommonModule } from '@app/common';
import { SubscriptionsModule } from 'src/subscriptions/subscriptions.module';
import { Feature } from 'src/subscriptions/entities/features.entity';
import { UserSubscription } from 'src/subscriptions/entities/user-subscription.entity';
import { PlanFeature } from 'src/subscriptions/entities/plan-feature.entity';
import { UserFeatureUsage } from 'src/subscriptions/entities/user-feature-usage.entity';
import { ChatHelperService } from './chat-helper.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChatMessage,
      Chat,
      Block,
      Feature,
      UserSubscription,
      PlanFeature,
      UserFeatureUsage,
    ]),
    forwardRef(() => AuthModule),
    forwardRef(() => UsersModule),
    NotificationsModule,
    CommonModule,
    forwardRef(() => SubscriptionsModule),
  ],
  controllers: [ChatsController],
  providers: [
    ChatsService,
    ImageModerationService,
    ChatHelperService,
    {
      provide: 'ChatHelperService',
      useExisting: ChatHelperService,
    },
  ],
  exports: [ChatsService, ChatHelperService, 'ChatHelperService'],
})
export class ChatsModule {}
