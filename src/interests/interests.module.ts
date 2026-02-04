import { Module } from '@nestjs/common';
import { InterestsService } from './interests.service';
import { InterestsController } from './interests.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Interest } from './entities/interest.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Module({
  imports: [TypeOrmModule.forFeature([Interest]), AuthModule, UsersModule],
  controllers: [InterestsController],
  providers: [InterestsService, ImageModerationService],
})
export class InterestsModule {}
