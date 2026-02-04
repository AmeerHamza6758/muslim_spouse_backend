import { Inject, Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { MulticastMessage } from 'firebase-admin/lib/messaging/messaging-api';

@Injectable()
export class FirebaseService {
  private readonly logger = new Logger(FirebaseService.name);
  private readonly messaging: admin.messaging.Messaging | null;

  constructor(
    @Inject('FIREBASE_ADMIN') private readonly firebaseAdmin: admin.app.App | null,
  ) {
    this.messaging = this.firebaseAdmin?.messaging() || null;
  }

  async sendNotification(data: MulticastMessage) {
    if (!this.messaging) return;
    try {
      await this.messaging.sendEachForMulticast(data);
    } catch (error) {
      this.logger.error('Error sending notifications:', error.stack);
    }
  }
}
