import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateHelpCenterCommentDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string' })
  readonly message: string;

  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'number' })
  readonly helpCenterId: number;

  @ApiProperty({ type: 'string', format: 'binary', required: false })
  readonly image: Express.Multer.File;
}
