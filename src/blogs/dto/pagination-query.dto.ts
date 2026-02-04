import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, IsOptional, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Page number (starts from 1)' })
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  @Min(1)
  page?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Number of items per page (limit)' })
  @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
  @Min(1)
  perPage?: number;
}

