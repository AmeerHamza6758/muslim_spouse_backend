import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

export class OauthSaveDto {
  @IsOptional()
  @ApiProperty({ type: 'string', format: 'binary', required: false })
  readonly file: Express.Multer.File;
}
