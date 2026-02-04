import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateInterestDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly name: string;

  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    format: 'binary',
  })
  readonly image: Express.Multer.File;
}
