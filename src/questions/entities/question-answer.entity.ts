import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Question } from './question.entity';
import { UserAnswer } from './user-answer.entity';

@Entity('question_answers')
export class QuestionAnswer {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => Question, (question) => question.id, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @OneToMany(() => UserAnswer, (user_answers) => user_answers.questionAnswer, {
    onDelete: 'CASCADE',
  })
  userAnswers: UserAnswer[];

  @Column({ default: false })
  allows_input: boolean;

  @Column({ type: 'varchar', length: 500, nullable: true })
  answer_text: string;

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
}
