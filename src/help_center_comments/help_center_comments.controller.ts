import {
  Controller,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { HelpCenterCommentService } from './help_center_comments.service';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ApiBearerAuth, ApiConsumes, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { CreateHelpCenterCommentDto } from './dto/create-help_center_comment.dto';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { unlink } from 'fs/promises';

@Controller('help-center-comment')
export class HelpCenterCommentController {
  constructor(
    private readonly helpCenterCommentService: HelpCenterCommentService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/help_center/comments',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async create(
    @Body() body: CreateHelpCenterCommentDto,
    @GetUser() user: User,
    @UploadedFile() image: Express.Multer.File,
  ) {
    if (image) {
      try {
        await this.imageModerationService.validateImageSafety(image.path);
      } catch (err) {
        await unlink(image.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });

        throw err;
      }
    }
    return this.helpCenterCommentService.create(body, user, image);
  }
}
