import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { HelpCenter } from 'src/help_center/entities/help_center.entity';

@Entity('help_centre_comment')
export class HelpCenterComment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('text', { nullable: true })
  message: string;

  @Column('text', { nullable: true })
  imageUrl: string;

  @ManyToOne(() => HelpCenter, (helpCenter) => helpCenter.messages, {
    onDelete: 'CASCADE',
  })
  ticket: HelpCenter;

  @ManyToOne(() => User, (user) => user.messages, {
    onDelete: 'CASCADE',
  })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
