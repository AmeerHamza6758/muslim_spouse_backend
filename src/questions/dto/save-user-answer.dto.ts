import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class SaveUserAnswerDto {
  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  readonly questionId: number;

  @IsOptional()
  @IsNumber()
  @ApiProperty({ required: false, type: 'number' })
  readonly questionAnswerId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly answer_text: string;
}
export class SaveUserAnswersDto {
  @ApiProperty({
    type: [SaveUserAnswerDto], // Array of SaveUserAnswerDto
    description: 'List of user answers',
    required: true,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveUserAnswerDto)
  answers: SaveUserAnswerDto[];
}
