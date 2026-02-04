import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('user_interactions')
@Index(['target_user_id', 'interaction_type'], { unique: false }) // Index for "Liked You" & "Visited You"
@Index(['user_id', 'interaction_type'], { unique: false }) // Index for "I Liked" & "Passed"
export class UserInteraction {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column()
  user_id: number; // Explicit column definition for user_id

  @Column()
  target_user_id: number; // Explicit column definition for target_user_id

  @Column({ type: 'enum', enum: ['like', 'pass', 'visit'] })
  interaction_type: 'like' | 'pass' | 'visit';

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

  // Define the Many-to-One relationship to the User entity
  @ManyToOne(() => User, (user) => user.sentInteractions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => User, (user) => user.receivedInteractions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'target_user_id' })
  targetUser: User;
}
