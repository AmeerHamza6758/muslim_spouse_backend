import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray } from 'class-validator';

export class AttachInterestsDto {
  @IsArray()
  @ArrayNotEmpty()
  @ApiProperty({ required: true, type: 'array', isArray: true })
  interestIds: number[];
}
