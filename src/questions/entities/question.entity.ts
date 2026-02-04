import { Title } from 'src/titles/entities/title.entity';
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
import { QuestionAnswer } from './question-answer.entity';
import { QuestionTag } from 'src/question-tags/entities/question-tag.entity';
import { UserAnswer } from './user-answer.entity';

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column()
  text: string;

  @Column({ nullable: true })
  image: string;

  @ManyToOne(() => Title, (title) => title.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'title_id' })
  title?: Title | null;

  @ManyToOne(() => QuestionTag, (tag) => tag.id)
  @JoinColumn({ name: 'question_tag_id' })
  tag?: QuestionTag | null;

  @Column({
    type: 'enum',
    enum: ['multiple_choice', 'text'],
  })
  type: 'multiple_choice' | 'text';

  @ManyToOne(() => Question, (question) => question.id, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'prev_question_id' })
  prevQuestion?: Question | null;

  @OneToMany(() => Question, (question) => question.prevQuestion)
  childQuestions: Question[];

  @Column({ type: 'varchar', nullable: true })
  prev_question_answer_text?: string;

  @Column({ type: 'text', nullable: true })
  meta?: string;

  @Column({ type: 'integer', default: 1 })
  order: number;

  @Column({ type: 'integer', default: 1 })
  sub_order: number;

  @Column({ default: false })
  show_on_profile: boolean;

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

  @OneToMany(() => QuestionAnswer, (answer) => answer.question)
  answers: QuestionAnswer[];

  @OneToMany(() => UserAnswer, (answer) => answer.question)
  userAnswers: UserAnswer[];
}
