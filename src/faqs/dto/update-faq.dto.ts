import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateFaqDto {
  @IsString()
  @IsOptional()
  @MinLength(3, { message: 'Question must be at least 3 characters long' })
  @MaxLength(500, { message: 'Question must not exceed 500 characters' })
  @Transform(({ value }) => (value && typeof value === 'string' ? value.trim() : value))
  @ApiPropertyOptional({
    type: 'string',
    description: 'FAQ question',
    minLength: 3,
    maxLength: 500,
    example: 'How do I reset my password?',
  })
  readonly question?: string;

  @IsString()
  @IsOptional()
  @MinLength(10, { message: 'Answer must be at least 10 characters long' })
  @MaxLength(2000, { message: 'Answer must not exceed 2000 characters' })
  @Transform(({ value }) => (value && typeof value === 'string' ? value.trim() : value))
  @ApiPropertyOptional({
    type: 'string',
    description: 'FAQ answer',
    minLength: 10,
    maxLength: 2000,
    example: 'You can reset your password by clicking on the "Forgot Password" link on the login page and following the instructions sent to your email.',
  })
  readonly answer?: string;
}

