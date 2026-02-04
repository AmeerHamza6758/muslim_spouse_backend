import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  UploadedFiles,
  Patch,
  UploadedFile,
  BadRequestException,
  Req,
} from '@nestjs/common';
import { PortfolioImagesService } from './portfolio-images.service';
import { CreatePortfolioImagesDto } from './dto/create-portfolio-image.dto';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common/decorators/get-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { UpdatePortfolioImageDto } from './dto/update-portfolio-image.dto';
import { RearrangeImageRepositoryDto } from './dto/rearrange-image-dto';
import { OwnsPortfolioImageGuard, RequestImageOwnerGuard } from '@app/common';
import { ImageAccessRequestsService } from './image-access-request.service';
import { ImageRequestDto } from './dto/image-request-dto';
import { unlink } from 'fs/promises';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Controller('portfolio-images')
@ApiBearerAuth()
@ApiTags('PortfolioImages')
@UseGuards(AuthGuard())
export class PortfolioImagesController {
  constructor(
    private readonly portfolioImagesService: PortfolioImagesService,
    private readonly imageAccessRequestService: ImageAccessRequestsService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post('upload-multiple')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: diskStorage({
        destination: './public/users/portfolio',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async uploadMultipleImages(
    @GetUser() user: User,
    @UploadedFiles() images: Express.Multer.File[],
    @Body() body: CreatePortfolioImagesDto,
  ) {
    if (!images || images.length === 0) {
      throw new BadRequestException('At least one image must be provided');
    }

    if (images && images.length) {
      for (const file of images) {
        try {
          await this.imageModerationService.validateImageSafety(file.path);
        } catch (err) {
          await unlink(file.path).catch((fsErr) => {
            console.error(`Failed to delete file ${file.path}:`, fsErr.message);
          });

          for (const img of images) {
            if (img !== file) {
              await unlink(img.path).catch(() => {});
            }
          }

          throw new BadRequestException(
            `Inappropriate image detected: ${file.originalname}`,
          );
        }
      }
    }

    return this.portfolioImagesService.uploadMultipleImages(user, images);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/users/portfolio',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async add(
    @GetUser() user: User,
    @Body() body: UpdatePortfolioImageDto,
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
    return this.portfolioImagesService.addImage(user, image, body);
  }

  @Post('request')
  async requestImages(@GetUser() user: User, @Body() body: ImageRequestDto) {
    return await this.imageAccessRequestService.generateRequest(user, body);
  }

  @Post(':requestId/approve')
  @UseGuards(RequestImageOwnerGuard)
  async approveAccess(@Param('requestId') requestId: number) {
    return this.imageAccessRequestService.approveAccess(requestId);
  }

  @Post(':requestId/reject')
  @UseGuards(RequestImageOwnerGuard)
  async rejectAccess(@Param('requestId') requestId: number) {
    return this.imageAccessRequestService.rejectAccess(requestId);
  }

  @Patch(':id/visibility')
  @UseGuards(OwnsPortfolioImageGuard)
  changeVisibility(@GetUser() user: User, @Param('id') id: number) {
    return this.portfolioImagesService.changeVisibility(user, id);
  }

  @Patch(':id/rearrange')
  @UseGuards(OwnsPortfolioImageGuard)
  rearrange(
    @GetUser() user: User,
    @Param('id') id: number,
    @Body() body: RearrangeImageRepositoryDto,
  ) {
    return this.portfolioImagesService.updateImagePosition(id, user, body);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseGuards(OwnsPortfolioImageGuard)
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/users/portfolio',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async update(
    @Param('id') id: number,
    @GetUser() user: User,
    @Body() body: UpdatePortfolioImageDto,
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
    return this.portfolioImagesService.updateImage(id, user, image, body);
  }

  @Get()
  findAll(@GetUser() user: User) {
    return this.portfolioImagesService.findAll(user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: number) {
    return this.portfolioImagesService.remove(id);
  }
}
