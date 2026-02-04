import { ApiProperty } from '@nestjs/swagger';
import { Allow } from 'class-validator';

export class CreatePortfolioImagesDto {
  @Allow()
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    required: true,
    description: 'Array of image files',
  })
  images: Express.Multer.File[];
}
