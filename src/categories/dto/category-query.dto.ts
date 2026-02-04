import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { BlogStatus } from '@app/common';

export class CategoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Filter by category ID',
    example: 1,
  })
  id?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by category name (partial match)',
    example: 'Dating',
  })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Filter by category slug',
    example: 'dating-tips',
  })
  slug?: string;

  @IsOptional()
  @IsEnum(BlogStatus)
  @ApiPropertyOptional({
    enum: BlogStatus,
    description: 'Filter by blog status (published or draft). Blog count will reflect only blogs with this status.',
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

