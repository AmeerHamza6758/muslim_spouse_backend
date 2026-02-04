import { ApiProperty } from '@nestjs/swagger';
import { Allow, IsNumber } from 'class-validator';

export class UpdatePortfolioImageDto {
  @Allow()
  @ApiProperty({ type: 'string', format: 'binary', required: true })
  readonly image: Express.Multer.File;

  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  readonly position: number;
}
