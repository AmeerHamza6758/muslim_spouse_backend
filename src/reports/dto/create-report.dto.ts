import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateReportDto {
  // @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'number' })
  reportedUserId: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  reason: string;


  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    format: 'binary',
  })
  readonly images: Express.Multer.File[];
}
