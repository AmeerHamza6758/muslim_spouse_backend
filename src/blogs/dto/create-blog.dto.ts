import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsArray,
  IsOptional,
  Min,
  IsInt,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { BlogStatus } from '@app/common';
import Api from 'twilio/lib/rest/Api';

export class CreateBlogDto {
  @IsInt()
  @IsNotEmpty()
  @Transform(({ value }) => parseInt(value, 10))
  @ApiProperty({ required: true, type: 'number', description: 'Category ID' })
  readonly category_id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', description: 'Blog title' })
  readonly title: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', description: 'Short description/excerpt' })
  readonly excerpt: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', description: 'Full blog content (HTML/markdown)' })
  readonly content: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Cover image file (multipart/form-data)',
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
    type: 'string',
    description: 'Array of tags (comma-separated or JSON string)',
    example: 'dating,tips,relationships',
  })
  readonly tags?: string[];

  @IsEnum(BlogStatus)
  @IsOptional()
  @ApiPropertyOptional({
    enum: BlogStatus,
    description: 'Blog status',
    default: BlogStatus.DRAFT,
    example: BlogStatus.PUBLISHED,
  })
  readonly status?: BlogStatus;

  @IsInt()
  @IsNotEmpty()
  @Min(1, { message: 'Read time cannot be zero. Minimum value is 1 minute.' })
  @Transform(({ value }) => parseInt(value, 10))
  @ApiProperty({ type: 'number', description: 'Estimated read time in minutes (minimum 1)', example: 5 })
  readonly read_time: number;


  // meta

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Meta title for SEO',
    example: '10 Tips for a Successful Relationship',
  })
  readonly meta_title?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Meta description for SEO',
    example: 'Discover essential tips for building and maintaining a successful relationship.',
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
    type: 'string',
    description: 'Array of meta keywords (comma-separated or JSON string)',
    example: 'relationship,dating,advice',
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
    type: 'string',
    description: 'Array of meta tags (comma-separated or JSON string)',
    example: 'love,relationship,dating',
  })
  readonly meta_tags?: string[];
}

