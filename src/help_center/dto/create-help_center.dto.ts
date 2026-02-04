import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateHelpCenterDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly subject: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly message: string;

  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    isArray: true,
  })
  readonly images?: Express.Multer.File[];
}
