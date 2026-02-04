import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class CreateAuthDto {}

export class CreateRegisterAuthDto {
  @ApiProperty({ required: true, type: 'string', example: 'user@example.com' })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @Matches(/^\S+@\S+\.\S+$/, { message: 'Email must not contain spaces' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  readonly email: string;
}

export class GenerateOtpDto {
  @ApiProperty({ required: true, type: 'string', example: 'user@example.com' })
  @IsEmail()
  @Matches(/^\S+@\S+\.\S+$/, { message: 'Email must not contain spaces' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  readonly email?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string' })
  phone_number?: string;
}

export class VerifyOtpDto {
  @ApiProperty({ required: false, type: 'string', example: 'user@example.com' })
  @IsEmail()
  @Matches(/^\S+@\S+\.\S+$/, { message: 'Email must not contain spaces' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  readonly email: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, type: 'string' })
  phone_number: string;

  @IsString()
  @IsNotEmpty()
  @Length(4, 4)
  @ApiProperty({ required: true, type: 'string' })
  otp: string;
}
