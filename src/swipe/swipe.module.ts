import { Module, forwardRef } from '@nestjs/common';
import { SwipeService } from './swipe.service';
import { SwipeController } from './swipe.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserInteraction } from './entities/user-interactions.entity';
import { UsersModule } from 'src/users/users.module';
import { AuthModule } from 'src/auth/auth.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { Block } from 'src/chats/entities/block.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserInteraction, Block]),
    AuthModule,
    UsersModule,
    NotificationsModule,
  ],
  controllers: [SwipeController],
  providers: [SwipeService],
})
export class SwipeModule {}
