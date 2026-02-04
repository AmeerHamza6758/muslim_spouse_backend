import {
  IsNotEmpty,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AssignFeatureToPlanDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({
    type: 'number',
    description: 'Feature ID to assign to plan',
    example: 1,
  })
  readonly feature_id: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiPropertyOptional({
    type: 'number',
    description:
      'Count limit for count-based features (e.g., intros). Null for boolean features.',
    example: 20,
  })
  readonly intros_count?: number;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'boolean',
    description: 'Whether this feature is enabled for this plan',
    default: true,
  })
  readonly enabled?: boolean;
}
