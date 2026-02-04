import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, ValidateNested } from 'class-validator';

class QuestionFilterDto {
  @IsNumber()
  questionId: number;

  @IsOptional()
  questionAnswerId?: number;

  @IsOptional()
  answerText?: string;
}

export class FilterMatchingsDto {
  @ApiProperty({ required: false, type: 'integer' })
  readonly minAge: number;

  @ApiProperty({ required: false, type: 'integer' })
  readonly maxAge: number;

  // @ApiProperty({ required: false, type: 'integer' })
  // readonly distance: number;

  @ApiPropertyOptional({
    type: [QuestionFilterDto],
    description: 'List of filters based on questions and answers (must be a JSON array string in query)',
    example: '[{"questionId":3,"questionAnswerId":12},{"questionId":5,"answerText":"Dogs"}]',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionFilterDto)
  @Transform(({ value }) => {
    if (!value) return [];
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) throw new Error();
        return parsed;
      } catch {
        throw new BadRequestException('Invalid filters format. Must be a valid JSON array string.');
      }
    }
    return Array.isArray(value) ? value : [value]; 
  })
  filters: QuestionFilterDto[] = [];  
}
