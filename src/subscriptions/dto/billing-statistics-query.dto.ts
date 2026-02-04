import { IsOptional, IsDateString, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum BillingPeriodFilter {
  MONTH = 'month',
  YEAR = 'year',
  CUSTOM = 'custom',
}

export class BillingStatisticsQueryDto {
  @ApiPropertyOptional({
    enum: BillingPeriodFilter,
    description: 'Filter period: month, year, or custom',
    example: BillingPeriodFilter.MONTH,
  })
  @IsOptional()
  @IsEnum(BillingPeriodFilter)
  period?: BillingPeriodFilter;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'Start date for custom range (ISO 8601)',
    example: '2024-01-01T00:00:00Z',
  })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'End date for custom range (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({
    type: Number,
    description: 'Year for month or year filter',
    example: 2024,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year?: number;

  @ApiPropertyOptional({
    type: Number,
    description: 'Month for month filter (1-12)',
    example: 1,
    minimum: 1,
    maximum: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

