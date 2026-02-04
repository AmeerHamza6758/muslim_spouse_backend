import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  JoinColumn,
} from 'typeorm';
import { Question } from './question.entity';
import { QuestionAnswer } from './question-answer.entity';

@Entity('user_answers')
@Index('idx_user_answers_user_id', ['user'])
@Index('idx_user_answers_question_id', ['question'])
@Index('idx_user_answers_answer_text_fts', ['answer_text'], {
  where: 'answer_text IS NOT NULL',
})
export class UserAnswer {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, (user) => user.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Question, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @ManyToOne(() => QuestionAnswer, (question) => question.userAnswers, {
    nullable: true,
  })
  @JoinColumn({ name: 'question_answer_id' })
  questionAnswer: QuestionAnswer;

  @Column({ type: 'varchar', length: 255, nullable: true })
  answer_text: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updated_at: Date;
}
