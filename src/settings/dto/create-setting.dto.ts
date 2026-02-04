import { SETTINGS_ENUMS } from '@app/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSettingDto {
  @IsEnum(SETTINGS_ENUMS)
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string', enum: SETTINGS_ENUMS })
  readonly key: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ required: true, type: 'string' })
  readonly value: string;

// Meta
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly meta_title?: string;

   @IsOptional()
  @IsString()
  @ApiProperty({ required: false, type: 'string' })
  readonly meta_description?: string;

  @IsOptional()
  @ApiProperty({ required: false, type: 'array', items: { type: 'string' } })
  readonly meta_keywords?: string[];

  @IsOptional()
  @ApiProperty({ required: false, type: 'array', items: { type: 'string' } })
  readonly meta_tags?: string[];

  // @IsOptional()
  // @IsString()
  // @ApiProperty({ required: false, type: 'string' })
  // readonly slug?: string;
}
