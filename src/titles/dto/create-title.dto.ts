import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTitleDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly name: string;

  // @ApiProperty({ type: 'string', format: 'binary', required: true })
  // readonly image: Express.Multer.File;
}
