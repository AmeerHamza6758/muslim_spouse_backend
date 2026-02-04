import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class ChangeStatusDto {
  @IsBoolean()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'boolean' })
  readonly status: boolean;
}
