import {
  IsString,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { CreatePlanDto } from './create-plan.dto';
import { PlanTier } from '@app/common';

export class UpdatePlanDto extends PartialType(CreatePlanDto) {
  @IsEnum(PlanTier)
  @IsOptional()
  @ApiPropertyOptional({
    enum: PlanTier,
    description: 'Plan tier',
    example: PlanTier.PREMIUM,
  })
  readonly tier?: PlanTier;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Plan name',
    example: 'Premium Plan',
  })
  readonly name?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Plan description',
  })
  readonly description?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Plan price',
    example: 19.99,
  })
  readonly price?: number;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'boolean',
    description: 'Whether to show this plan to users',
  })
  readonly isActiveShow?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'boolean',
    description: 'Whether the plan is active/enabled',
  })
  readonly is_active?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @ApiPropertyOptional({
    type: 'number',
    description: 'Subscription duration in days (null for lifetime)',
  })
  readonly duration_days?: number;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Stripe price ID for payment integration',
  })
  readonly stripe_price_id?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Stripe product ID',
  })
  readonly stripe_product_id?: string;
}
