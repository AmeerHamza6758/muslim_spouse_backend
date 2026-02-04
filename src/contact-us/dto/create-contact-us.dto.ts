import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateContactUsDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', description: 'Contact name' })
  readonly name: string;

  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', description: 'Contact email' })
  readonly email: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string', description: 'Contact phone number' })
  readonly phone?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string', description: 'Contact subject' })
  readonly subject?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string', description: 'Contact message' })
  readonly message?: string;
}

