import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreatePhoneRegisterAuthDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true, type: 'string' })
  readonly phone_number: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly name: string;
}
