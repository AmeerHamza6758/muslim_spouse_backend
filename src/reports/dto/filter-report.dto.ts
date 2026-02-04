import { PaginationDto } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class FilterReportDto extends PaginationDto {
  @ApiProperty({ required: false, type: 'string' })
  @IsOptional()
  @IsString()
  readonly search: string;
}
