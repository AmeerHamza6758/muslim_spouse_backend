import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, IsOptional, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Page number (starts from 1)', default: 1 })
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return 1;
    }
    return parseInt(value, 10);
  })
  @Min(1)
  page: number;

  @IsNumber()
  @ApiPropertyOptional({ type: 'number', description: 'Number of items per page (limit)', default: 10 })
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return 10;
    }
    return parseInt(value, 10);
  })
  @Min(1)
  perPage: number;
}

