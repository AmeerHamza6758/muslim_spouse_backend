import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFiles,
  Patch,
  BadRequestException,
} from '@nestjs/common';
import { HelpCenterService } from './help_center.service';
import { CreateHelpCenterDto } from './dto/create-help_center.dto';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ApiBearerAuth, ApiConsumes, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { HELP_CENTERSearchDto } from './dto/search-help_center.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { UpdateHelpCenterStatusDto } from './dto/update_help_center_status.dto';
import { unlink } from 'fs/promises';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Controller('help-center')
export class HelpCenterController {
  constructor(
    private readonly helpCenterService: HelpCenterService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('images', 5, {
      storage: diskStorage({
        destination: './public/help_center',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async create(
    @Body() body: CreateHelpCenterDto,
    @UploadedFiles() images: Express.Multer.File[],
    @GetUser() user: User,
  ) {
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
    return this.helpCenterService.create(body, user, images);
  }

  @Get()
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'perPage', required: false })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Can be name, email, ticketId, or mobile',
  })
  findAll(@Query() query: HELP_CENTERSearchDto, @GetUser() user: User) {
    return this.helpCenterService.findAll(query, user);
  }

  @Get(':id')
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  findByID(@Param('id') id: number, @GetUser() user: User) {
    return this.helpCenterService.findOne(id, user);
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  async updateStatus(
    @Param('id') id: number,
    @Body() dto: UpdateHelpCenterStatusDto,
    @GetUser() user: User,
  ) {
    return this.helpCenterService.updateStatus(id, dto.status, user);
  }
}
