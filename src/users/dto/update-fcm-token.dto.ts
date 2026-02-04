import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateFcmTokenDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true, type: 'string' })
  fcmToken: string;
}
