import {
  IsEmail,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { GENDER_ENUMS } from '@app/common';
import { PartialType } from '@nestjs/mapped-types';

export class ProfileDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string', format: 'YYYY-MM-DD' })
  readonly dob: string;

  @IsOptional()
  @IsEnum(GENDER_ENUMS)
  @ApiProperty({
    required: false,
    enum: GENDER_ENUMS,
    default: GENDER_ENUMS.MALE,
  })
  readonly gender: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly location: string;

  @IsOptional()
  @IsLatitude()
  @ApiProperty({ required: false, type: 'string' })
  readonly lat: string;

  @IsOptional()
  @IsLongitude()
  @ApiProperty({ required: false, type: 'string' })
  readonly long: string;

  @IsOptional()
  @ApiProperty({ type: 'string', format: 'binary', required: false })
  readonly image: Express.Multer.File;

  @IsOptional()
  profile_pic: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly name: string;

  @IsOptional()
  @IsEmail()
  @ApiProperty({ required: false, type: 'string' })
  readonly email: string;

  @IsOptional()
  @ApiProperty({ required: false, type: 'number' })
  readonly height: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly bio: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly my_ideal_spouse: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string', example: '+1234567890' })
  readonly phone_number: string;
}

export class UpdateProfileDto extends PartialType(ProfileDto) {}
