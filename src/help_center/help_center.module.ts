import { Module } from '@nestjs/common';
import { HelpCenterService } from './help_center.service';
import { HelpCenterController } from './help_center.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { HelpCenter } from './entities/help_center.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { BullModule } from '@nestjs/bull';
import { CommonModule, QUEUE_NAMES } from '@app/common';
import { HelpCenterComment } from 'src/help_center_comments/entities/help_center_comments.entity';
import { HelpCenterImage } from 'src/help_center_images/entities/help_center_image.entity';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.EMAILS,
    }),
    TypeOrmModule.forFeature([
      User,
      HelpCenter,
      HelpCenterComment,
      HelpCenterImage,
    ]),
    AuthModule,
    UsersModule,
    CommonModule,
  ],
  controllers: [HelpCenterController],
  providers: [HelpCenterService, ImageModerationService],
})
export class HelpCenterModule {}
