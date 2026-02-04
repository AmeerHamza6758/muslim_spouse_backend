import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateCategoryDto {
  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Category name',
    example: 'Dating Tips',
  })
  readonly name?: string;
}

