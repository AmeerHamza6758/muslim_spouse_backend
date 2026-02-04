import { UPLOAD_TYPE_ENUM } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional } from 'class-validator';

export class UploadDto {
  @IsOptional()
  @ApiProperty({ type: 'string', format: 'binary', required: false })
  readonly file: Express.Multer.File;
}

export class UploadIntroTypeDto extends UploadDto {
  @IsNotEmpty()
  @IsEnum(UPLOAD_TYPE_ENUM)
  @ApiProperty({ required: true, enum: UPLOAD_TYPE_ENUM })
  readonly type: string;
}
