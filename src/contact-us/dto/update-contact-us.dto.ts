import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateContactUsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    description: 'Contact name',
    example: 'John Doe',
  })
  readonly name?: string;

  @IsEmail()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    description: 'Contact email',
    example: 'john@example.com',
  })
  readonly email?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    description: 'Contact phone number',
    example: '+1234567890',
  })
  readonly phone?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    description: 'Contact subject',
    example: 'Inquiry about services',
  })
  readonly subject?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    type: 'string',
    description: 'Contact message',
    example: 'I would like to know more about your services.',
  })
  readonly message?: string;
}

