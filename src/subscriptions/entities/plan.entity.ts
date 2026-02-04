import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PlanFeature } from './plan-feature.entity';
import { UserSubscription } from './user-subscription.entity';
import { BillingPeriod, PlanTier } from '@app/common';

@Entity('plans')
@Index(['tier'], { where: '"deleted_at" IS NULL' })
@Index(['billing_period'], { where: '"deleted_at" IS NULL' })
@Index(['is_active'], { where: '"deleted_at" IS NULL' })
export class Plan {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'varchar', length: 50 })
  tier: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: 'Base price before discount',
  })
  price: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
    name: 'final_price',
    comment: 'Calculated price after discount (for display only)',
  })
  finalPrice: number | null;

  @Column({
    type: 'boolean',
    default: true,
    name: 'is_active_show',
    comment: 'Show plan on pricing page',
  })
  isActiveShow: boolean;

  @Column({
    type: 'boolean',
    default: true,
    comment: 'Enable plan for new subscriptions',
  })
  is_active: boolean;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'month',
    comment: 'Billing cycle type',
  })
  billing_period: BillingPeriod;

  @Column({
    type: 'int',
    nullable: true,
    default: 1,
    comment: 'Number of billing periods (e.g., 3 for quarterly)',
  })
  interval_count: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    default: 0,
    comment: 'Discount percentage (0-100)',
  })
  discount_percentage: number;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    name: 'discount_valid_from',
    comment: 'Discount start date',
  })
  discountValidFrom: Date | null;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    name: 'discount_valid_to',
    comment: 'Discount end date',
  })
  discountValidTo: Date | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    comment: 'Stripe Price ID (base price)',
  })
  stripe_price_id: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    comment: 'Stripe Product ID',
  })
  stripe_product_id: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    comment: 'Stripe Coupon ID for active discount',
  })
  stripe_coupon_id: string | null;

  @CreateDateColumn({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;

  @UpdateDateColumn({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updated_at: Date;

  @DeleteDateColumn()
  deleted_at?: Date;

  @OneToMany(() => PlanFeature, (planFeature) => planFeature.plan)
  planFeatures: PlanFeature[];

  @OneToMany(() => UserSubscription, (userSubscription) => userSubscription.plan)
  userSubscriptions: UserSubscription[];
}