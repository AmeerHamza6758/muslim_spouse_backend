import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Plan } from './plan.entity';
import { Feature } from './features.entity';

@Entity('plan_features')
@Unique(['plan_id', 'feature_id'])
export class PlanFeature {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'plan_id' })
  plan_id: number;

  @Column({ name: 'feature_id' })
  feature_id: number;

  @Column({ type: 'int', nullable: true })
  intros_count: number; // Count value for intros feature (null for boolean features)

  @Column({ type: 'boolean', default: true })
  enabled: boolean; // Whether this feature is enabled for this plan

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

  @ManyToOne(() => Plan, (plan) => plan.planFeatures, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'plan_id' })
  plan: Plan;

  @ManyToOne(() => Feature, (feature) => feature.planFeatures, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'feature_id' })
  feature: Feature;
}
