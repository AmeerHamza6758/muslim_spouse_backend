import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsEnum, IsArray, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { BlogStatus } from '@app/common';

export class BlogQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Filter by blog ID',
    example: 1,
  })
  id?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by blog title (partial match)',
    example: 'Dating Tips',
  })
  title?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by blog slug',
    example: 'dating-tips',
  })
  slug?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by excerpt (partial match)',
    example: 'Learn about',
  })
  excerpt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Filter by category ID',
    example: 1,
  })
  categoryId?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by category name (partial match)',
    example: 'Dating',
  })
  categoryName?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((tag: string) => tag.trim());
      }
    }
    return value;
  })
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by tags (comma-separated or JSON array)',
    example: 'dating,tips,relationships',
  })
  tags?: string[];

  @IsOptional()
  @IsEnum(BlogStatus)
  @ApiPropertyOptional({
    enum: BlogStatus,
    description: 'Filter by blog status',
    example: BlogStatus.PUBLISHED,
  })
  status?: BlogStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Page number (starts from 1). Defaults to 1 if not provided.',
    example: 1,
  })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Number of items per page. Defaults to 10 if not provided.',
    example: 10,
  })
  perPage?: number;
}

