import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class OptionObject {
  @IsNumber()
  @IsOptional()
  @ApiProperty({ required: false, type: 'number' })
  id?: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: Boolean,
    default: false,
    description: 'Whether the option allows user input',
  })
  allows_input?: boolean;

  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: String,
    description: 'A single selectable option as a string',
    example: 'Option 1',
  })
  option?: string;
}
export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly text: string;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  @Transform(({ value }) => parseInt(value, 10))
  readonly title_id: number;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ required: true, type: 'number' })
  @Transform(({ value }) => parseInt(value, 10))
  readonly tag_id: number;

  @IsNotEmpty()
  @IsEnum(['multiple_choice', 'text'])
  @ApiProperty({
    required: true,
    type: 'string',
    enum: ['multiple_choice', 'text'],
  })
  readonly type: string;

  @IsOptional()
  // @ValidateNested({ each: true }) // Ensure validation for each element
  // @Type(() => OptionObject) // Transform each item into an instance of OptionObject
  // @IsArray()
  // @ApiProperty({
  //   required: false,
  //   type: OptionObject,
  //   isArray: true,
  //   description: 'Array of options for the question',
  //   example: [
  //     { "allows_input": true, "option": "Option 1" },
  //     { "allows_input": false, "option": "Option 2" }
  //   ]
  // })
  // @Transform(({ value }) => {
  //   if (!value) return [];

  //   if (typeof value === 'string') {
  //     try {
  //       const parsed = JSON.parse(value);
  //       return Array.isArray(parsed) ? parsed.map(item =>
  //         typeof item === 'string' ? JSON.parse(item) : item
  //       ) : [parsed]; // Ensure all are parsed objects
  //     } catch (error) {
  //       return [];
  //     }
  //   }

  //   if (Array.isArray(value)) {
  //     return value.map(item =>
  //       typeof item === 'string' ? JSON.parse(item) : item
  //     );
  //   }

  //   return [];
  // })
  readonly options?: string;

  @IsNumber()
  @IsOptional()
  @ApiProperty({ required: false, type: 'number' })
  @Transform(({ value }) => (value ? parseInt(value, 10) : null))
  readonly prev_question_id: number;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string' })
  readonly prev_question_answer_text: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly meta: string;

  @IsBoolean()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'boolean', default: false })
  @Transform(({ value }) => value === 'true' || value === true)
  readonly show_on_profile: boolean;

  @IsOptional()
  @ApiProperty({ type: 'string', format: 'binary', required: true })
  readonly image: Express.Multer.File;
}
