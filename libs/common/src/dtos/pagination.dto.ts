import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class PaginationDto {
  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  @Transform(({ value }) => parseInt(value))
  @Min(1)
  page: number = 1;

  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  @Transform(({ value }) => parseInt(value))
  @Min(1)
  perPage: number = 1;
}
