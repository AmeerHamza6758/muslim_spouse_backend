import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateChatDto {
  @ApiProperty({ required: true, type: 'number' })
  @IsNumber()
  @IsNotEmpty()
  readonly recipientId: number;
}

export class CreateMessageDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string' })
  readonly content?: string;

  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    format: 'binary',
  })
  file?: Express.Multer.File;
}
