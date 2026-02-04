import { INTERACTION_TYPE } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber } from 'class-validator';

export class CreateSwipeDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'number' })
  readonly target_user_id: number;

  @IsEnum(INTERACTION_TYPE)
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', enum: INTERACTION_TYPE })
  readonly interaction_type: INTERACTION_TYPE;
}

export class CreateVisitedDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'number' })
  target_user_id: number;
}
