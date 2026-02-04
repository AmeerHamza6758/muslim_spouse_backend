import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsArray,
  IsOptional,
  Min,
  IsInt,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { BlogStatus } from '@app/common';

export class UpdateBlogDto {
  @IsInt()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    return parseInt(value, 10);
  })
  @ApiPropertyOptional({ type: 'number', description: 'Category ID' })
  readonly category_id?: number;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ type: 'string', description: 'Blog title' })
  readonly title?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ type: 'string', description: 'Short description/excerpt' })
  readonly excerpt?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ type: 'string', description: 'Full blog content (HTML/markdown)' })
  readonly content?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Cover image file (multipart/form-data) or URL string',
  })
  readonly cover_image?: string;

   @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Alt text for the cover image',
    example: 'A beautiful sunset over the mountains',
  })
  readonly alt_img?: string;  


  @IsArray()
  @IsString({ each: true })
  @IsOptional()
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
    type: [String],
    description: 'Array of tags (comma-separated or JSON string)',
    example: ['dating', 'tips', 'relationships'],
  })
  readonly tags?: string[];

  @IsEnum(BlogStatus)
  @IsOptional()
  @ApiPropertyOptional({
    enum: BlogStatus,
    description: 'Blog status',
    example: BlogStatus.PUBLISHED,
  })
  readonly status?: BlogStatus;

  @IsInt()
  @IsOptional()
  @Min(1, { message: 'Read time cannot be zero. Minimum value is 1 minute.' })
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    return parseInt(value, 10);
  })
  @ApiPropertyOptional({ type: 'number', description: 'Estimated read time in minutes (minimum 1)' })
  readonly read_time?: number;


 
  // meta

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Meta title for SEO',
    example: 'Top 10 Dating Tips for Successful Relationships',
  })
  readonly meta_title?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Meta description for SEO',
    example: 'Discover the top 10 dating tips to help you build successful and lasting relationships.',
  })
  readonly meta_description?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((keyword: string) => keyword.trim());
      }
    }
    return value;
  })
  @ApiPropertyOptional({
    type: [ String ],
    description: 'Array of meta keywords (comma-separated or JSON string)',
    example: ['dating', 'relationships', 'tips'],
  })
  readonly meta_keywords?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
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
    type: [ String ],
    description: 'Array of meta tags (comma-separated or JSON string)',
    example: ['love', 'dating advice', 'relationship tips'],
  })
  readonly meta_tags?: string[];


}

