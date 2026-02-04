import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Repository, IsNull } from 'typeorm';
import { CategoryQueryDto } from './dto/category-query.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Blog } from 'src/blogs/entities/blog.entity';
import { CommonService } from '@app/common';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Blog)
    private readonly blogRepository: Repository<Blog>,
    private readonly commonService: CommonService,
  ) { }

  async findAll(query: CategoryQueryDto): Promise<{
    results: Array<{
      id: number;
      name: string;
      slug: string;
      blogCount: number;
      created_at: Date;
      updated_at: Date;
    }>;
    count: number;
    page: number;
    perPage: number;
    hasNext: boolean;
    hasPrevious: boolean;
  }> {
    const queryBuilder = this.categoryRepository
      .createQueryBuilder('category')
      .where('category.deleted_at IS NULL')
      .orderBy('category.created_at', 'DESC');

    if (query.id) {
      queryBuilder.andWhere('category.id = :id', { id: query.id });
    }

    if (query.name) {
      queryBuilder.andWhere('category.name ILIKE :name', {
        name: `%${query.name}%`,
      });
    }

    if (query.slug) {
      queryBuilder.andWhere('category.slug = :slug', { slug: query.slug });
    }

    const page = query.page || 1;
    const perPage = query.perPage || 10;
    const skip = (page - 1) * perPage;

    const countQueryBuilder = this.categoryRepository
      .createQueryBuilder('category')
      .where('category.deleted_at IS NULL');

    if (query.id) {
      countQueryBuilder.andWhere('category.id = :id', { id: query.id });
    }

    if (query.name) {
      countQueryBuilder.andWhere('category.name ILIKE :name', {
        name: `%${query.name}%`,
      });
    }

    if (query.slug) {
      countQueryBuilder.andWhere('category.slug = :slug', {
        slug: query.slug,
      });
    }

    const totalCount = await countQueryBuilder.getCount();
    queryBuilder.skip(skip).take(perPage);

    const categories = await queryBuilder.getMany();

    const categoriesWithCounts = await Promise.all(
      categories.map(async (category) => {
        const blogCountWhere: any = { 
          category: { id: category.id },
          deleted_at: IsNull(),
        };

        if (query.status) {
          blogCountWhere.status = query.status;
        }

        const blogCount = await this.blogRepository.count({
          where: blogCountWhere,
        });

        return {
          id: category.id,
          name: category.name,
          slug: category.slug,
          blogCount,
          created_at: category.created_at,
          updated_at: category.updated_at,
        };
      }),
    );

    const totalPages = Math.ceil(totalCount / perPage);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      results: categoriesWithCounts,
      count: totalCount,
      page,
      perPage,
      hasNext,
      hasPrevious,
    };
  }

  async create(body: CreateCategoryDto): Promise<Category> {
    const existingCategory = await this.categoryRepository.findOne({
      where: { name: body.name },
    });

    if (existingCategory) {
      throw new ConflictException(
        `Category with name "${body.name}" already exists`,
      );
    }

    const slug = await this.commonService.generateSlug(
      body.name,
      async (slugToCheck: string) => {
        const existing = await this.categoryRepository.findOne({
          where: { slug: slugToCheck },
        });
        return !!existing;
      },
    );

    return await this.categoryRepository.save({
      ...body,
      slug,
    });
  }

  async update(id: number, body: UpdateCategoryDto): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const nameChanged = body.name && body.name !== category.name;

    if (nameChanged) {
      const existingCategory = await this.categoryRepository.findOne({
        where: { name: body.name },
      });

      if (existingCategory && existingCategory.id !== id) {
        throw new ConflictException(
          `Category with name "${body.name}" already exists`,
        );
      }
    }

    let slug = category.slug;

    if (nameChanged) {
      slug = await this.commonService.generateSlug(
        body.name,
        async (slugToCheck: string) => {
          if (slugToCheck === category.slug) {
            return false;
          }
          const existing = await this.categoryRepository.findOne({
            where: { slug: slugToCheck },
          });
          return !!existing;
        },
      );
    }

    return await this.categoryRepository.save({
      ...category,
      ...body,
      slug,
    });
  }

  async remove(id: number): Promise<{ message: string }> {
    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    await this.blogRepository.softDelete({ category: { id } });

    await this.categoryRepository.softDelete({ id });
    return {
      message: 'Category deleted successfully',
    };
  }

  async checkNameAvailability(name: string): Promise<{ available: boolean }> {
    const queryBuilder = this.categoryRepository
      .createQueryBuilder('category')
      .where('category.name = :name', { name })
      .andWhere('category.deleted_at IS NULL');

    const existing = await queryBuilder.getOne();

    return { available: !existing };
  }
}

