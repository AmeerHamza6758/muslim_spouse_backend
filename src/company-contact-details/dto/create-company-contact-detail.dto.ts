import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  IsEmail,
  ArrayMaxSize,
  ArrayMinSize,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCompanyContactDetailDto {
  @IsArray()
  @IsOptional()
  @ArrayMaxSize(10, { message: 'Email array cannot exceed 10 items' })
  @IsEmail({}, { each: true, message: 'Each email must be a valid email address' })
  @Transform(({ value }) => {
    if (!value || !Array.isArray(value)) return value;
    return value.map((email: string) => (typeof email === 'string' ? email.trim() : email));
  })
  @ApiPropertyOptional({
    type: [String],
    description: 'Array of email addresses (max 10)',
    example: ['info@example.com', 'support@example.com'],
    maxItems: 10,
  })
  readonly email?: string[];

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(10, { message: 'Phone array cannot exceed 10 items' })
  @IsString({ each: true, message: 'Each phone must be a string' })
  @MinLength(5, { each: true, message: 'Each phone number must be at least 5 characters' })
  @MaxLength(20, { each: true, message: 'Each phone number must not exceed 20 characters' })
  @Transform(({ value }) => {
    if (!value || !Array.isArray(value)) return value;
    return value.map((phone: string) => (typeof phone === 'string' ? phone.trim() : phone));
  })
  @ApiPropertyOptional({
    type: [String],
    description: 'Array of phone numbers (max 10)',
    example: ['+1234567890', '+0987654321'],
    maxItems: 10,
  })
  readonly phone?: string[];

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(10, { message: 'Location array cannot exceed 10 items' })
  @IsString({ each: true, message: 'Each location must be a string' })
  @MinLength(5, { each: true, message: 'Each location must be at least 5 characters' })
  @MaxLength(200, { each: true, message: 'Each location must not exceed 200 characters' })
  @Transform(({ value }) => {
    if (!value || !Array.isArray(value)) return value;
    return value.map((location: string) => (typeof location === 'string' ? location.trim() : location));
  })
  @ApiPropertyOptional({
    type: [String],
    description: 'Array of locations/addresses (max 10)',
    example: ['123 Main St, City, Country', '456 Second St, City, Country'],
    maxItems: 10,
  })
  readonly location?: string[];

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(20, { message: 'Business hours array cannot exceed 20 items' })
  @IsString({ each: true, message: 'Each business hour must be a string' })
  @MinLength(5, { each: true, message: 'Each business hour must be at least 5 characters' })
  @MaxLength(100, { each: true, message: 'Each business hour must not exceed 100 characters' })
  @Transform(({ value }) => {
    if (!value || !Array.isArray(value)) return value;
    return value.map((hours: string) => (typeof hours === 'string' ? hours.trim() : hours));
  })
  @ApiPropertyOptional({
    type: [String],
    description: 'Array of business hours (max 20)',
    example: ['Monday-Friday: 9AM-5PM', 'Saturday: 10AM-2PM'],
    maxItems: 20,
  })
  readonly business_hours?: string[];
}
