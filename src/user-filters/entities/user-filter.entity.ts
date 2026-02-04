import { User } from 'src/users/entities/user.entity';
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

@Entity('user_filters')
@Unique(['user'])
export class UserFilter {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => User, (user) => user.filters)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'jsonb',
    nullable: true,
    default: () => `'{}'::jsonb`,
  })
  filters: {
    staticFilters?: {
      minAge?: number;
      maxAge?: number;
      // distance?: number;
      lat?: number;
      long?: number;
      addressLine?: string;
      country?: string;
      state?: string;
      city?: string;
      street?: string;
      plusCode?: string;
    };
    dynamicFilters?: {
      questionId: string;
      answerId: string;
      answerText: string;
    }[];
  };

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
}
