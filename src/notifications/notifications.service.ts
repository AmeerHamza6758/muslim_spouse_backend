import { Injectable } from '@nestjs/common';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { Repository } from 'typeorm';
import {
  NOTIFICATION_TYPES,
  PaginationDto,
  PROCESS_NAME,
  QUEUE_NAMES,
} from '@app/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectQueue(QUEUE_NAMES.EMAILS)
    private readonly emailQueue: Queue,
    @InjectQueue(QUEUE_NAMES.NOTIFICATIONS)
    private readonly notificationsQueue: Queue,
  ) {}

  async create(
    fcm_token: string | null,
    recipientId: number,
    type: NOTIFICATION_TYPES,
    title: string,
    body: string,
    senderId?: number,
    data?: Record<string, any>,
  ) {
    console.log('jere');
    // Save notification to the database
    const notification = await this.notificationRepository.save({
      recipient: { id: recipientId },
      sender: senderId ? { id: senderId } : null,
      title,
      body,
      type,
      data,
    });

    // Send push notification if needed
    if (fcm_token) {
      await this.notificationsQueue.add(PROCESS_NAME.SEND_NOTIFICATIONS, {
        tokens: [fcm_token],
        notification: {
          title,
          body,
        },
        data,
      });
    }

    return notification;
  }
  // Just Send Notification Without Saving to DB

  async pushNotification(
    fcm_token: string | null,
    recipientId: number,
    type: NOTIFICATION_TYPES,
    title: string,
    body: string,
    senderId?: number,
    data?: Record<string, any>,
  ) {
    // Directly push notification without storing it in the DB.
    if (fcm_token) {
      await this.notificationsQueue.add(PROCESS_NAME.SEND_NOTIFICATIONS, {
        tokens: [fcm_token], // Pass the FCM token dynamically
        notification: {
          title,
          body,
        },
        data,
      });
    }
  }

  async findAll(user: User, query: PaginationDto) {
    const { page, perPage } = query;
    const skip = (page - 1) * perPage;

    const [results, count] = await this.notificationRepository.findAndCount({
      where: { recipient: { id: user.id } },
      order: { created_at: 'desc' },
      skip,
      take: perPage,
      relations: ['sender'],
      select: {
        sender: {
          id: true,
          name: true,
          email: true,
          profile_pic: true,
        },
      },
    });
    return {
      results,
      count,
    };
  }
  // Mark All As Read
  async markAllAsRead(user: User) {
    const result = await this.notificationRepository
      .createQueryBuilder()
      .update(Notification)
      .set({ isRead: true })
      .where('recipient_id = :userId', { userId: user.id })
      .execute();

    const updatedNotifications = await this.notificationRepository.find({
      where: { recipient: { id: user.id } },
      order: { created_at: 'DESC' },
    });

    return {
      updatedCount: result.affected || 0,
      notifications: updatedNotifications,
    };
  }
  // Mark Single Notitfication ad read
  async markAsRead(user: User, notificationId: number) {
    const result = await this.notificationRepository
      .createQueryBuilder()
      .update(Notification)
      .set({ isRead: true })
      .where('recipient_id = :userId', { userId: user.id })
      .andWhere('id = :notificationId', { notificationId })
      .execute();

    const updatedNotification = await this.notificationRepository.findOne({
      where: { id: notificationId },
    });

    return {
      updatedCount: result.affected || 0,
      notification: updatedNotification,
    };
  }

  findOne(id: number) {
    return `This action returns a #${id} notification`;
  }

  update(id: number, updateNotificationDto: UpdateNotificationDto) {
    return `This action updates a #${id} notification`;
  }

  async remove(id: number) {
    console.log('Deleting notification with ID:', id);
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      return { message: 'Notification not found' };
    }
    const deletedNotification = await this.notificationRepository.delete({
      id,
    });
    return {
      message: `Notification deleted successfully Notification data ${deletedNotification}`,
    };
  }

  async deleteNotificationByRequest(
    type: NOTIFICATION_TYPES,
    requestId: number,
  ) {
    const record = await this.notificationRepository
      .createQueryBuilder('notification')
      .where("notification.data ->> 'type' = :type", { type })
      .andWhere("notification.data ->> 'requestId' = :requestId", { requestId })
      .getOne();
    return await this.notificationRepository.delete({ id: record?.id });
  }
}
