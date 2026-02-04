import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { Plan } from './plan.entity';

export enum SubscriptionStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
  PENDING = 'pending',
}

@Entity('user_subscriptions')
@Index(['user_id', 'isActive'], { where: '"deleted_at" IS NULL' })
export class UserSubscription {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ name: 'plan_id' })
  plan_id: number;

  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.ACTIVE,
  })
  status: SubscriptionStatus;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean; // Whether this subscription is currently active

  @Column({
    type: 'timestamp with time zone',
    name: 'start_date',
  })
  startDate: Date;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    name: 'end_date',
  })
  endDate: Date | null; // null for lifetime subscriptions

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    name: 'cancelled_at',
  })
  cancelledAt: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripe_subscription_id: string; // Stripe subscription ID

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripe_invoice_id: string; // Stripe invoice ID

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

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Plan, (plan) => plan.userSubscriptions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'plan_id' })
  plan: Plan;
}
