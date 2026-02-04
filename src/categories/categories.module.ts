import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Blog } from 'src/blogs/entities/blog.entity';
import { AuthModule } from 'src/auth/auth.module';
import { CommonModule } from '@app/common';

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, Blog]),
    AuthModule,
    CommonModule,
  ],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}

