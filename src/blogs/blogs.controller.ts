import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Query,
  UnauthorizedException,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { BlogsService } from './blogs.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { BlogQueryDto } from './dto/blog-query.dto';
import { BlogStatus } from '@app/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { unlink } from 'fs/promises';
import { OptionalAuthGuard } from './guards/optional-auth.guard';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';

@Controller('blogs')
@ApiTags('Blogs')
export class BlogsController {
  constructor(
    private readonly blogsService: BlogsService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('cover_image', {
      storage: diskStorage({
        destination: './public/blogs',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  @ApiOperation({ summary: 'Create a new blog with image upload (admin only)' })
  async create(
    @Body() createBlogDto: CreateBlogDto,
    @UploadedFile() coverImage?: Express.Multer.File,
  ) {
    if (coverImage) {
      try {
        await this.imageModerationService.validateImageSafety(coverImage.path);
      } catch (err) {
        await unlink(coverImage.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });
        throw err;
      }
    }
    return this.blogsService.create(createBlogDto, coverImage);
  }

  @Get()
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get blogs with filtering and pagination',
    description:
      'Get blogs filtered by id, title, slug, excerpt, categoryId, categoryName, tags, and status. Public users can only see published blogs. Authenticated admins can see all statuses. Always returns paginated results with defaults: page 1, perPage 10.',
  })
  findAll(@Query() query: BlogQueryDto, @GetUser() user?: User) {
    if (!user) {
      if (query.status && query.status !== BlogStatus.PUBLISHED) {
        throw new UnauthorizedException('Only authenticated admins can access non-published blogs');
      }
      query.status = BlogStatus.PUBLISHED;
    }
    return this.blogsService.findAll(query);
  }

  @Get(':slug/related')
  @ApiOperation({ summary: 'Get related articles (public - only published)' })
  @ApiParam({ name: 'slug', type: 'string', description: 'Blog slug' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of related articles to return (default: 5)',
  })
  getRelatedArticles(
    @Param('slug') slug: string,
    @Query('limit') limit?: number,
  ) {
    return this.blogsService.getRelatedArticles(slug, limit ? parseInt(limit.toString(), 10) : 5);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('cover_image', {
      storage: diskStorage({
        destination: './public/blogs',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  @ApiOperation({ summary: 'Update a blog with image upload (admin only)' })
  @ApiParam({ name: 'id', type: 'number', description: 'Blog ID' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBlogDto: UpdateBlogDto,
    @UploadedFile() coverImage?: Express.Multer.File,
  ) {
    if (coverImage) {
      try {
        await this.imageModerationService.validateImageSafety(coverImage.path);
      } catch (err) {
        await unlink(coverImage.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });
        throw err;
      }
    }
    return this.blogsService.update(id, updateBlogDto, coverImage);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a blog (admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Blog deleted successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Blog deleted successfully',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Blog not found',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.blogsService.remove(id);
  }
}

