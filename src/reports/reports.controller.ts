import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { FilterReportDto } from './dto/filter-report.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { unlink } from 'fs/promises';

@Controller('reports')
@ApiTags('Reports')
@UseGuards(AuthGuard())
@ApiBearerAuth()
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('images', 5, {
      storage: diskStorage({
        destination: './public/reports',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async create(
    @GetUser() user: User,
    @Body() body: CreateReportDto,
    @UploadedFiles() images: Express.Multer.File[],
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
    return this.reportsService.create(user, body, images);
  }

  @Get()
  getAllReports(@Query() query: FilterReportDto) {
    return this.reportsService.getAllReports(query);
  }

  @Get('get-by-userId/:userId')
  getAllReportsByUserId(@Param('userId') userId: number) {
    return this.reportsService.getAllReportsByUserId(userId);
  }

  @Patch(':id/approved')
  approvedReport(@Param('id') id: number) {
    return this.reportsService.approved(id);
  }

  @Patch(':id/rejected')
  rejectReport(@Param('id') id: number) {
    return this.reportsService.reject(id);
  }
}
