import { Module, forwardRef } from '@nestjs/common';
import { BlogsService } from './blogs.service';
import { BlogsController } from './blogs.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Blog } from './entities/blog.entity';
import { Category } from 'src/categories/entities/category.entity';
import { AuthModule } from 'src/auth/auth.module';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { CommonModule } from '@app/common';
import { CategoriesModule } from 'src/categories/categories.module';
import { OptionalAuthGuard } from './guards/optional-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Blog, Category]),
    AuthModule,
    CommonModule,
    forwardRef(() => CategoriesModule),
  ],
  controllers: [BlogsController],
  providers: [BlogsService, ImageModerationService, OptionalAuthGuard],
  exports: [BlogsService],
})
export class BlogsModule {}

