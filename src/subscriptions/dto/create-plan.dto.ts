import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillingPeriod, PlanTier } from '@app/common';

export class CreatePlanDto {
  @IsEnum(PlanTier)
  @IsNotEmpty()
  @ApiProperty({
    required: true,
    enum: PlanTier,
    description: 'Plan tier',
    example: PlanTier.ESSENTIAL,
  })
  readonly tier: PlanTier;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    required: true,
    type: 'string',
    description: 'Plan name',
    example: 'Basic Monthly Plan',
  })
  readonly name: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    description: 'Plan description',
    example: 'Basic subscription plan with essential features',
  })
  readonly description?: string;

  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  @ApiProperty({
    required: true,
    type: 'number',
    description: 'Plan price',
    example: 9.99,
  })
  readonly price: number;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'boolean',
    description: 'Whether to show this plan to users',
    default: true,
  })
  readonly isActiveShow?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    type: 'boolean',
    description: 'Whether the plan is active/enabled',
    default: true,
  })
  readonly is_active?: boolean;

  @IsEnum(BillingPeriod)
  @IsNotEmpty()
  @ApiProperty({
    enum: BillingPeriod,
    description: 'Billing period type: day, week, month, year, or lifetime',
    example: BillingPeriod.MONTH,
  })
  readonly billing_period: BillingPeriod;

  @ValidateIf((o) => o.billing_period !== BillingPeriod.LIFETIME)
  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  @Max(999)
  @ApiPropertyOptional({
    type: 'number',
    description:
      'Interval count (e.g., 1 for monthly, 3 for quarterly, 15 for 15 days). Not required for lifetime plans.',
    example: 1,
  })
  readonly interval_count?: number;


  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  @ApiPropertyOptional({
    type: 'number',
    description:
      'Discount percentage (0-100). Discounts are handled via Stripe Coupons and are NOT permanent. ' +
      'If provided, discount_valid_from and discount_valid_to must also be provided. ' +
      'A Stripe Coupon will be automatically created with the specified validity period.',
    example: 15,
  })
  readonly discount_percentage?: number;

  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description:
      'Discount valid from date. Required if discount_percentage is provided. ' +
      'The discount will only be active from this date onwards.',
    example: '2024-01-01T00:00:00Z',
  })
  readonly discount_valid_from?: Date;

  @IsOptional()
  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description:
      'Discount valid to date. Required if discount_percentage is provided. ' +
      'The discount will expire after this date. Must be after discount_valid_from.',
    example: '2024-12-31T23:59:59Z',
  })
  readonly discount_valid_to?: Date;
}