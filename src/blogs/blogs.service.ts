import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Blog } from './entities/blog.entity';
import { BlogStatus, sanitizeHtmlContent } from '@app/common';
import { Category } from 'src/categories/entities/category.entity';
import { Repository, IsNull } from 'typeorm';
import { BlogQueryDto } from './dto/blog-query.dto';
import { CommonService } from '@app/common';

@Injectable()
export class BlogsService {
  constructor(
    @InjectRepository(Blog)
    private readonly blogRepository: Repository<Blog>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly commonService: CommonService,
  ) { }

  private formatImageUrl(path: string): string {
    if (!path) return path;
    return path.replace(/^\.\/public/, '/public');
  }

  async findOne(id: number): Promise<Blog> {
    const blog = await this.blogRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['category'],
    });
    if (!blog) {
      throw new NotFoundException(`Blog with ID ${id} not found`);
    }
    return blog;
  }

  async create(body: CreateBlogDto, coverImage?: Express.Multer.File): Promise<Blog> {
    const category = await this.categoryRepository.findOne({
      where: { id: body.category_id },
    });
    if (!category) {
      throw new NotFoundException(`Category with ID ${body.category_id} not found`);
    }

    const slug = await this.commonService.generateSlug(
      body.title,
      async (slugToCheck: string) => {
        const existing = await this.blogRepository.findOne({
          where: { slug: slugToCheck, deleted_at: IsNull() },
        });
        return !!existing;
      },
    );

    const status = body.status || BlogStatus.DRAFT;
    const blogData: Partial<Blog> = {
      category: { id: category.id } as any,
      title: body.title,
      slug,
      excerpt: body.excerpt,
      content: sanitizeHtmlContent(body.content),
      cover_image: coverImage
        ? this.formatImageUrl(coverImage.path)
        : body.cover_image ? this.formatImageUrl(body.cover_image) : body.cover_image,
     alt_img:body.alt_img,
        tags: body.tags || [],
      status,
      meta_title:body.meta_title,
      meta_description:body.meta_description,
      meta_keywords:body.meta_keywords,
      meta_tags:body.meta_tags,
      read_time: body.read_time,
      published_at: status === BlogStatus.PUBLISHED ? new Date() : null,
    };

    return await this.blogRepository.save(blogData);
  }

  async getRelatedArticles(slug: string, limit: number = 5): Promise<Omit<Blog, 'content'>[]> {
    const blog = await this.blogRepository.findOne({
      where: { slug, deleted_at: IsNull() },
      relations: ['category'],
    });
    
    if (!blog) {
      throw new NotFoundException(`Blog with slug "${slug}" not found`);
    }

    return await this.blogRepository.find({
      where: {
        category: { id: blog.category.id },
        status: BlogStatus.PUBLISHED,
        deleted_at: IsNull(),
      },
      relations: ['category'],
      order: { created_at: 'DESC' },
      take: limit + 1,
    }).then((blogs) => {
      return blogs
        .filter((b) => b.slug !== slug)
        .slice(0, limit)
        .map(({ content, ...rest }) => rest);
    });
  }

  async update(
    id: number,
    body: UpdateBlogDto,
    coverImage?: Express.Multer.File,
  ): Promise<Blog> {
    const blog = await this.findOne(id);

    if (body.category_id && body.category_id !== blog.category.id) {
      const category = await this.categoryRepository.findOne({
        where: { id: body.category_id },
      });
      if (!category) {
        throw new NotFoundException(`Category with ID ${body.category_id} not found`);
      }
      blog.category = category;
    }

    // Generate slug if title changed
    const titleChanged = body.title && body.title !== blog.title;
    let slug = blog.slug;

    if (titleChanged) {
      slug = await this.commonService.generateSlug(
        body.title,
        async (slugToCheck: string) => {
          // Don't count the current blog's slug as existing
          if (slugToCheck === blog.slug) {
            return false;
          }
          const existing = await this.blogRepository.findOne({
            where: { slug: slugToCheck, deleted_at: IsNull() },
          });
          return !!existing;
        },
      );
    }

    // Handle cover image: prioritize uploaded file, then body.cover_image, then keep existing
    let coverImageUrl = blog.cover_image;
    if (coverImage) {
      coverImageUrl = this.formatImageUrl(coverImage.path);
    } else if (body.cover_image) {
      coverImageUrl = this.formatImageUrl(body.cover_image);
    }

    const newStatus = body.status ?? blog.status;
    // Set published_at when status changes to PUBLISHED (only if it wasn't already published)
    let publishedAt = blog.published_at;
    if (newStatus === BlogStatus.PUBLISHED && blog.status !== BlogStatus.PUBLISHED) {
      publishedAt = new Date();
    }

    const updateData: Partial<Blog> = {
      title: body.title ?? blog.title,
      slug,
      excerpt: body.excerpt ?? blog.excerpt,
      content: body.content ? sanitizeHtmlContent(body.content) : blog.content,
      cover_image: coverImageUrl,
      tags: body.tags ?? blog.tags,
      status: newStatus,
      read_time: body.read_time ?? blog.read_time,
      published_at: publishedAt,
    };

    return await this.blogRepository.save({ ...blog, ...updateData });
  }

  async remove(id: number): Promise<{ message: string }> {
    await this.findOne(id);
    await this.blogRepository.softDelete({ id });
    return {
      message: 'Blog deleted successfully',
    };
  }

  async findAll(query: BlogQueryDto): Promise<{
    results: Omit<Blog, 'content'>[];
    count: number;
    page: number;
    perPage: number;
    hasNext: boolean;
    hasPrevious: boolean;
  }> {
    const queryBuilder = this.blogRepository
      .createQueryBuilder('blog')
      .leftJoinAndSelect('blog.category', 'category')
      .where('blog.deleted_at IS NULL');

    if (query.id) {
      queryBuilder.andWhere('blog.id = :id', { id: query.id });
    }

    if (query.title) {
      queryBuilder.andWhere('blog.title ILIKE :title', {
        title: `%${query.title}%`,
      });
    }

    if (query.slug) {
      queryBuilder.andWhere('blog.slug = :slug', { slug: query.slug });
    }

    if (query.excerpt) {
      queryBuilder.andWhere('blog.excerpt ILIKE :excerpt', {
        excerpt: `%${query.excerpt}%`,
      });
    }

    if (query.categoryId) {
      queryBuilder.andWhere('blog.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.categoryName) {
      queryBuilder.andWhere('category.name ILIKE :categoryName', {
        categoryName: `%${query.categoryName}%`,
      });
    }

    if (query.tags && query.tags.length > 0) {
      // Use jsonb_array_elements_text to check if any tag matches
      queryBuilder.andWhere(
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements_text(blog.tags) AS tag
          WHERE tag = ANY(:tags)
        )`,
        { tags: query.tags },
      );
    }

    if (query.status) {
      queryBuilder.andWhere('blog.status = :status', { status: query.status });
    }

    queryBuilder.orderBy('blog.created_at', 'DESC');

    const page = query.page || 1;
    const perPage = query.perPage || 10;
    const skip = (page - 1) * perPage;

    const countQueryBuilder = this.blogRepository
      .createQueryBuilder('blog')
      .leftJoin('blog.category', 'category')
      .where('blog.deleted_at IS NULL');

    if (query.id) {
      countQueryBuilder.andWhere('blog.id = :id', { id: query.id });
    }

    if (query.title) {
      countQueryBuilder.andWhere('blog.title ILIKE :title', {
        title: `%${query.title}%`,
      });
    }

    if (query.slug) {
      countQueryBuilder.andWhere('blog.slug = :slug', { slug: query.slug });
    }

    if (query.excerpt) {
      countQueryBuilder.andWhere('blog.excerpt ILIKE :excerpt', {
        excerpt: `%${query.excerpt}%`,
      });
    }

    if (query.categoryId) {
      countQueryBuilder.andWhere('blog.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.categoryName) {
      countQueryBuilder.andWhere('category.name ILIKE :categoryName', {
        categoryName: `%${query.categoryName}%`,
      });
    }

    if (query.tags && query.tags.length > 0) {
      countQueryBuilder.andWhere(
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements_text(blog.tags) AS tag
          WHERE tag = ANY(:tags)
        )`,
        { tags: query.tags },
      );
    }

    if (query.status) {
      countQueryBuilder.andWhere('blog.status = :status', { status: query.status });
    }

    const totalCount = await countQueryBuilder.getCount();

    queryBuilder.skip(skip).take(perPage);

    const results = await queryBuilder.getMany();

    // const resultsWithoutContent = results.map(({ content, ...rest }) => rest);

    const totalPages = Math.ceil(totalCount / perPage);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      results,
      count: totalCount,
      page,
      perPage,
      hasNext,
      hasPrevious,
    };
  }

}

