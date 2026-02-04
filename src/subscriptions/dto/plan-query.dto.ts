import { IsOptional, IsInt, IsBoolean, IsString } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PlanQueryDto {
  @IsOptional()
  @IsInt()
  @ApiPropertyOptional({ description: 'Filter by plan ID', example: 1 })
  id?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Filter by active plans' })
  isActive?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Filter by plans visible to users' })
  isActiveShow?: string;
}
