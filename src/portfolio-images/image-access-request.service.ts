import {
  Injectable,
  NotFoundException,
  ConflictException,
  forwardRef,
  Inject,
  BadGatewayException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImageAccessRequest } from './entities/image-request-access.entity';
import {
  NOTIFICATION_TYPES,
  NotificationMessages,
  REQUEST_STATUSES,
} from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ImageRequestDto } from './dto/image-request-dto';
import { PortfolioImagesService } from './portfolio-images.service';
import { UsersService } from 'src/users/users.service';
import { PortfolioImage } from './entities/portfolio-image.entity';
import { NotificationsService } from 'src/notifications/notifications.service';

@Injectable()
export class ImageAccessRequestsService {
  constructor(
    @InjectRepository(ImageAccessRequest)
    private readonly imageAccessRequestRepository: Repository<ImageAccessRequest>,
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    private readonly notificationService: NotificationsService,
  ) {}

  async findOne(options: any) {
    if (!options || !options.hasOwnProperty('where')) {
      options = {
        where: options,
        relations: ['viewer', 'owner'],
      };
    } else {
      options = { ...options, relations: ['viewer', 'owner'] };
    }
    return await this.imageAccessRequestRepository.findOne(options);
  }

  async generateRequest(user: User, body: ImageRequestDto) {
    const currentDate = new Date();
    const { user_id } = body;

    // Fetch all image access requests by the owner (user_id) and viewer (user)
    const requests = await this.imageAccessRequestRepository.find({
      where: { owner: { id: user_id }, viewer: { id: user.id } },
    });

    // Check if the user has made 3 or more requests
    if (requests.length >= 3)
      throw new BadGatewayException(
        'Maximum requests reached, unable to create new request.',
      );

    // Check if any request was made within the last 24 hours
    const recentRequest = requests.find(
      (request) =>
        request.status !== REQUEST_STATUSES.PENDING &&
        request.created_at &&
        currentDate.getTime() - new Date(request.created_at).getTime() <
          24 * 60 * 60 * 1000, // 24 hours
    );

    if (recentRequest)
      throw new BadGatewayException(
        'You can only create a new request after 24 hours from your last request.',
      );

    // Check if there is any pending request; if so, prevent creating a new one
    const hasPendingRequest = requests.some(
      (request) => request.status === REQUEST_STATUSES.PENDING,
    );

    if (hasPendingRequest)
      throw new BadGatewayException(
        'You cannot create a new request while there is an existing pending request.',
      );

    const requestedUser = await this.userService.findBy({
      where: { id: user_id },
    });

    if (!requestedUser) throw new NotFoundException('Request User not found');

    const data = await this.imageAccessRequestRepository.save({
      viewer: user,
      owner: requestedUser,
    });

    // send notifications
    if (requestedUser.fcm_token) {
      await this.notificationService.create(
        requestedUser.fcm_token,
        requestedUser.id,
        NOTIFICATION_TYPES.REQUEST,
        NotificationMessages.MEDIA_REQUEST.title,
        NotificationMessages.MEDIA_REQUEST.body(user.name),
        user.id,
        {
          type: NOTIFICATION_TYPES.REQUEST,
          recipientId: requestedUser.id.toString(),
          senderId: user.id?.toString(),
          requestId: data.id,
        },
      );
    }
    delete data.viewer.password;
    delete data.owner.password;
    return data;
  }
  // Approve the access request
  async approveAccess(requestId: number) {
    const request = await this.findOne({ id: requestId });

    if (!request) throw new NotFoundException('Request not found');

    if (request.status !== REQUEST_STATUSES.PENDING)
      throw new ConflictException('Request is already processed');

    request.status = REQUEST_STATUSES.APPROVED;

    await this.notificationService.deleteNotificationByRequest(
      NOTIFICATION_TYPES.REQUEST,
      request.id,
    );
    const updatedRequest =
      await this.imageAccessRequestRepository.save(request);

    if (request?.viewer?.fcm_token) {
      console.log(true, 'From notification');
      await this.notificationService.create(
        request?.viewer.fcm_token,
        request.viewer.id,
        NOTIFICATION_TYPES.APPROVED,
        NotificationMessages.MEDIA_REQUEST_APPROVED.title,
        NotificationMessages.MEDIA_REQUEST_APPROVED.body(request.owner.name),
        request.owner.id,
        {
          type: NOTIFICATION_TYPES.APPROVED,
          recipientId: request.viewer.id.toString(),
          senderId: request.owner.id?.toString(),
          requestId: request.id.toString(),
        },
      );
    }

    return updatedRequest;
  }
  // Reject the access request
  async rejectAccess(requestId: number) {
    const request = await this.findOne({ id: requestId });
    if (!request) throw new NotFoundException('Request not found');

    if (request.status !== REQUEST_STATUSES.PENDING)
      throw new ConflictException('Request is already processed');

    request.status = REQUEST_STATUSES.REJECTED;

    await this.notificationService.deleteNotificationByRequest(
      NOTIFICATION_TYPES.REQUEST,
      request.id,
    );

    const updatedRequest =
      await this.imageAccessRequestRepository.save(request);

    if (request?.viewer.fcm_token) {
      await this.notificationService.create(
        request.viewer.fcm_token,
        request.viewer.id,
        NOTIFICATION_TYPES.REJECTED,
        NotificationMessages.MEDIA_REQUEST_REJECTED.title,
        NotificationMessages.MEDIA_REQUEST_REJECTED.body(request.owner.name),
        request.owner.id,
        {
          type: NOTIFICATION_TYPES.REJECTED,
          recipientId: request.viewer.id.toString(),
          senderId: request.owner.id?.toString(),
          requestId: request.id.toString(),
        },
      );
    }

    return updatedRequest;
  }

  async maskImages(
    images: PortfolioImage[],
    owner: User,
    user: User,
  ): Promise<PortfolioImage[]> {
    const userHasAccess = await this.checkUserAccessToImage(owner, user);
    const mappedImages = images.map((image: PortfolioImage) => {
      if (image.is_locked && !userHasAccess) {
        image.image_url = 'locked';
      } else {
        image.is_locked = false;
      }
      return image;
    });

    return mappedImages;
  }

  async checkUserAccessToImage(owner: User, user: User): Promise<boolean> {
    // Check if there's an approved access request between owner and viewer (user)
    const imageAccessRequest = await this.findOne({
      where: {
        owner: { id: owner.id },
        viewer: { id: user.id },
        status: REQUEST_STATUSES.APPROVED,
      },
      order: { created_at: 'DESC' },
    });

    return !!imageAccessRequest;
  }

  async getUserRequests(owner: User, user: User) {
    return this.imageAccessRequestRepository.find({
      where: {
        owner: { id: owner.id },
        viewer: { id: user.id },
      },
    });
  }
}
