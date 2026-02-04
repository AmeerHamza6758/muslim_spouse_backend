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
import { Feature } from './features.entity';
import { UserSubscription } from './user-subscription.entity';

@Entity('user_feature_usage')
@Index(['subscription_id', 'feature_id', 'user_id'], {
  where: '"deleted_at" IS NULL',
})
@Index(['subscription_id', 'feature_id'], {
  where: '"deleted_at" IS NULL',
})
@Index(['user_id', 'feature_id', 'usage_month', 'usage_year'], {
  where: '"deleted_at" IS NULL',
})
@Index(['user_id', 'usage_month', 'usage_year'], {
  where: '"deleted_at" IS NULL',
})
export class UserFeatureUsage {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ name: 'feature_id' })
  feature_id: number;

  @Column({ name: 'subscription_id', nullable: true })
  subscription_id: number; // Link to user_subscriptions for limit enforcement

  @Column({ type: 'int', default: 1 })
  usage_count: number; // Number of times this feature was used (for count-based features)

  @Column({ type: 'int' })
  usage_month: number; // Month (1-12) for reporting/analytics (calendar month)

  @Column({ type: 'int' })
  usage_year: number; // Year for reporting/analytics (calendar year)

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // Additional tracking info (e.g., chat_id for intros, interaction_id, etc.)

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

  @ManyToOne(() => Feature, (feature) => feature.userUsages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'feature_id' })
  feature: Feature;

  @ManyToOne(() => UserSubscription, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'subscription_id' })
  subscription: UserSubscription;
}
