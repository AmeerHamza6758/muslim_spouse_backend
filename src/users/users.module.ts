import { forwardRef, Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserOtp } from './entities/user-otp.entity';
import { AuthModule } from 'src/auth/auth.module';
import { CommonModule, CommonService } from '@app/common';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { PortfolioImage } from 'src/portfolio-images/entities/portfolio-image.entity';
import { UserInteraction } from 'src/swipe/entities/user-interactions.entity';
import { PortfolioImagesModule } from 'src/portfolio-images/portfolio-images.module';
import { UserFilter } from 'src/user-filters/entities/user-filter.entity';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { ChatsModule } from 'src/chats/chats.module';
import { Block } from 'src/chats/entities/block.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserOtp,
      UserAnswer,
      PortfolioImage,
      UserInteraction,
      UserFilter,
      Block
    ]),
    forwardRef(() => AuthModule),
    forwardRef(() => PortfolioImagesModule),
    forwardRef(() => ChatsModule),
    CommonModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, ImageModerationService],
  exports: [UsersService],
})
export class UsersModule {}
