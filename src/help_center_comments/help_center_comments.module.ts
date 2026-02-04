import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { BullModule } from '@nestjs/bull';
import { CommonModule, QUEUE_NAMES } from '@app/common';
import { HelpCenterComment } from './entities/help_center_comments.entity';
import { HelpCenter } from 'src/help_center/entities/help_center.entity';
import { HelpCenterCommentController } from './help_center_comments.controller';
import { HelpCenterCommentService } from './help_center_comments.service';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.EMAILS,
    }),
    TypeOrmModule.forFeature([User, HelpCenter, HelpCenterComment]),
    AuthModule,
    UsersModule,
    CommonModule,
  ],
  controllers: [HelpCenterCommentController],
  providers: [HelpCenterCommentService, ImageModerationService],
})
export class HelpCenterCommentModule {}
