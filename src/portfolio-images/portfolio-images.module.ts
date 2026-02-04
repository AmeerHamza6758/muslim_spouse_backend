import { forwardRef, Module } from '@nestjs/common';
import { PortfolioImagesService } from './portfolio-images.service';
import { PortfolioImagesController } from './portfolio-images.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PortfolioImage } from './entities/portfolio-image.entity';
import { AuthModule } from 'src/auth/auth.module';
import { ImageAccessRequest } from './entities/image-request-access.entity';
import { OwnsPortfolioImageGuard, RequestImageOwnerGuard } from '@app/common';
import { ImageAccessRequestsService } from './image-access-request.service';
import { UsersModule } from 'src/users/users.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PortfolioImage, ImageAccessRequest]),
    forwardRef(() => AuthModule),
    forwardRef(() => UsersModule),
    forwardRef(() => NotificationsModule),
  ],
  controllers: [PortfolioImagesController],
  providers: [
    PortfolioImagesService,
    ImageAccessRequestsService,
    OwnsPortfolioImageGuard,
    RequestImageOwnerGuard,
    ImageModerationService,
  ],
  exports: [ImageAccessRequestsService, PortfolioImagesService],
})
export class PortfolioImagesModule {}
