import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsObject,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TrackFeatureUsageDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({
    type: 'number',
    description: 'Feature ID to track usage for',
    example: 1,
  })
  readonly feature_id: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Usage count (defaults to 1)',
    default: 1,
    example: 1,
  })
  readonly usage_count?: number;

  @IsObject()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'object',
    description: 'Additional metadata (e.g., chat_id, interaction_id)',
    example: { chat_id: 123, interaction_id: 456 },
    additionalProperties: true,
  })
  readonly metadata?: Record<string, any>;
}
