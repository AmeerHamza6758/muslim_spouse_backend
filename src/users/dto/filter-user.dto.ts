import { PaginationDto } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class FilterUserDto extends PaginationDto {
  @ApiProperty({ required: false, type: 'string' })
  @IsOptional()
  @IsString()
  readonly search: string;
}

export class FilterRegistrationTrendsDto {
  @ApiProperty({
    description: 'Select trend period (daily, weekly, monthly)',
    enum: ['daily', 'weekly', 'monthly'],
    required: true,
  })
  @IsEnum(['daily', 'weekly', 'monthly'], {
    message: 'Period must be daily, weekly, or monthly',
  })
  period: 'daily' | 'weekly' | 'monthly';
}
