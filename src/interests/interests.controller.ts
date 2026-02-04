import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InterestsService } from './interests.service';
import { CreateInterestDto } from './dto/create-interest.dto';
import { UpdateInterestDto } from './dto/update-interest.dto';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { AttachInterestsDto } from './dto/attach-interests.dto';
import { GetUser, imageFileValidator } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { unlink } from 'fs/promises';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Controller('interests')
@UseGuards(AuthGuard())
@ApiTags('Interests')
@ApiBearerAuth()
export class InterestsController {
  constructor(
    private readonly interestsService: InterestsService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/interests',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  ) 
  async create(
    @Body() body: CreateInterestDto,
    @UploadedFile(imageFileValidator(true))
    image: Express.Multer.File,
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
    return this.interestsService.create(body, image);
  }

  @Post('attach')
  attachInterests(@GetUser() user: User, @Body() body: AttachInterestsDto) {
    return this.interestsService.attachInterests(user.id, body);
  }

  @Get()
  findAll() {
    return this.interestsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.interestsService.findOne(+id);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/interests',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async update(
    @Param('id') id: number,
    @Body() updateInterestDto: UpdateInterestDto,
    @UploadedFile(imageFileValidator(false))
    image: Express.Multer.File,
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
    return this.interestsService.update(id, updateInterestDto, image);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: number) {
    return this.interestsService.remove(id);
  }
}
