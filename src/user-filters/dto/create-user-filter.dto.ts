import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsObject,
  IsArray,
  IsString,
  IsNumber,
} from 'class-validator';

class StaticFiltersDto {
  @ApiProperty({ description: 'Minimum age', example: 18 })
  @IsOptional()
  @IsNumber()
  minAge?: number;

  @ApiProperty({ description: 'Maximum age', example: 35 })
  @IsOptional()
  @IsNumber()
  maxAge?: number;

  @ApiProperty({ description: 'Minimum distance', example: 5 })
  @IsOptional()
  @IsNumber()
  minDistance?: number;

  @ApiProperty({ description: 'Maximum distance', example: 50 })
  @IsOptional()
  @IsNumber()
  maxDistance?: number;

  @ApiProperty({ description: 'Latitude', example: 37.7749 })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiProperty({ description: 'Longitude', example: -122.4194 })
  @IsOptional()
  @IsNumber()
  long?: number;

  // 🆕 Address-related fields below
  @ApiProperty({
    description: 'Full address line',
    example:
      'C8C8+XQR, Shahi Rd, Officers Colony Rahim Yar Khan, 64200, Pakistan',
  })
  @IsOptional()
  @IsString()
  addressLine?: string;

  @ApiProperty({ description: 'Country name', example: 'Pakistan' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ description: 'State or province name', example: 'Punjab' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ description: 'City name', example: 'Rahim Yar Khan' })
  @IsOptional()
  @IsString()
  city?: string;

  // @ApiProperty({ description: 'Street name', example: 'Shahi Rd' })
  // @IsOptional()
  // @IsString()
  // street?: string;

  // @ApiProperty({ description: 'Postal code', example: '64200' })
  // @IsOptional()
  // @IsString()
  // postalCode?: string;

  // @ApiProperty({ description: 'Plus Code', example: 'C8C8+XQR' })
  // @IsOptional()
  // @IsString()
  // plusCode?: string;
}

class DynamicFiltersDto {
  @ApiProperty({ description: 'Question ID', example: '1234' })
  @IsString()
  questionId: string;

  @ApiProperty({ description: 'Answer ID', example: '5678' })
  @IsString()
  answerId: string;

  @ApiProperty({ description: 'Answer text', example: 'Yes' })
  @IsString()
  answerText: string;
}

export class CreateUserFilterDto {
  @ApiProperty({
    description: 'User filters including static and dynamic ones',
    type: Object,
    additionalProperties: true,
    example: {
      staticFilters: {
        minAge: 18,
        maxAge: 35,
        // distance: 5,
        lat: 37.7749,
        long: -122.4194,
        addressLine:
          'C8C8+XQR, Shahi Rd, Officers Colony Rahim Yar Khan, 64200, Pakistan',
        country: 'Pakistan',
        city: 'Rahim Yar Khan',
        state: 'Pubjab',
        // street: 'Shahi Rd',
        // postalCode: '64200',
      },
      dynamicFilters: [
        { questionId: '1234', answerId: '5678', answerText: 'Yes' },
        { questionId: '4321', answerId: '8765', answerText: 'Yes' },
      ],
    },
  })
  @IsOptional()
  @IsObject()
  filters?: {
    staticFilters?: StaticFiltersDto;
    dynamicFilters?: DynamicFiltersDto[];
  };
}
