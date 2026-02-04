import { forwardRef, Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { AuthModule } from 'src/auth/auth.module';
import { BullModule } from '@nestjs/bull';
import { QUEUE_NAMES } from '@app/common';

@Module({
  imports: [
    BullModule.registerQueue(
      {
        name: QUEUE_NAMES.EMAILS,
      },
      {
        name: QUEUE_NAMES.NOTIFICATIONS,
      },
    ),
    TypeOrmModule.forFeature([Notification]),
    forwardRef(() => AuthModule),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
