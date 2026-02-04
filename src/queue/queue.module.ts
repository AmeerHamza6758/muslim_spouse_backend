import { Module } from '@nestjs/common';
import { EmailProcessor } from './email.processor';
import { NotificationsProcessor } from './notification.processor';
import { FirebaseModule } from 'src/firebase/firebase.module';
import { FirebaseService } from 'src/firebase/firebase.service';

@Module({
  imports: [FirebaseModule],
  providers: [FirebaseService, EmailProcessor, NotificationsProcessor],
  exports: [EmailProcessor],
})
export class QueueModule {}
