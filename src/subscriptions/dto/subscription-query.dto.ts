import { IsOptional, IsInt, IsString, IsEnum, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SubscriptionStatus } from '../entities/user-subscription.entity';

export class SubscriptionQueryDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : undefined;
  })
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    description: 'Filter by user ID',
    example: 1,
    type: Number,
  })
  user_id?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : undefined;
  })
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    description: 'Filter by plan ID',
    example: 1,
    type: Number,
  })
  plan_id?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    if (typeof value === 'string') {
      const normalized = value.toLowerCase().trim();
      // Map to enum values (case-insensitive)
      if (normalized === 'active') return SubscriptionStatus.ACTIVE;
      if (normalized === 'cancelled') return SubscriptionStatus.CANCELLED;
      if (normalized === 'expired') return SubscriptionStatus.EXPIRED;
      if (normalized === 'pending') return SubscriptionStatus.PENDING;
      // Invalid value - return undefined to skip validation
      return undefined;
    }
    // If already an enum value, return as-is
    if (Object.values(SubscriptionStatus).includes(value as SubscriptionStatus)) {
      return value;
    }
    return undefined;
  })
  @IsEnum(SubscriptionStatus, {
    message: 'status must be one of: active, cancelled, expired, pending (case-insensitive)',
  })
  @ApiPropertyOptional({
    description: 'Filter by subscription status (case-insensitive)',
    enum: SubscriptionStatus,
    example: SubscriptionStatus.ACTIVE,
  })
  status?: SubscriptionStatus;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'Filter by active state. Pass as string: "true" or "false"',
    example: 'true',
    type: String,
  })
  is_active?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : undefined;
  })
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({
    description: 'Number of results per page (default: 50)',
    example: 50,
    type: Number,
    default: 50,
  })
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  })
  @IsInt()
  @Min(0)
  @ApiPropertyOptional({
    description: 'Number of results to skip (for pagination)',
    example: 0,
    type: Number,
    default: 0,
  })
  offset?: number;
}

