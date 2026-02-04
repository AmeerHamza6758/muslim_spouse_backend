import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Page number (starts from 1)', required: true })
  @Transform(({ value }) => parseInt(value, 10))
  @Min(1)
  page: number;

  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Number of items per page (limit)', required: true })
  @Transform(({ value }) => parseInt(value, 10))
  @Min(1)
  perPage: number;
}

