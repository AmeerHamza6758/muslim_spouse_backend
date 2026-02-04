import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';
import { PROCESS_NAME, QUEUE_NAMES } from '@app/common';
import { FirebaseService } from 'src/firebase/firebase.service';

@Processor(QUEUE_NAMES.NOTIFICATIONS)
export class NotificationsProcessor {
  constructor(private readonly firebaseService: FirebaseService) {}

  @Process(`${PROCESS_NAME.SEND_NOTIFICATIONS}`)
  async handleLocalSendNotifications(job: Job) {
    const { data } = job;
    console.log(data);
    await this.firebaseService.sendNotification(data);
  }
}
