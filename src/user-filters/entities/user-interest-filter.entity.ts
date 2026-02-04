import { User } from 'src/users/entities/user.entity';
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_interest_filters')
export class UserInterestFilter {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  questionId: string;

  @Column()
  answerId: string;

  @Column()
  answerText: string;

  @Column({ default: 1 })
  count: number;
}
