import { HelpCenterStatus } from '@app/common';
import { HelpCenterComment } from 'src/help_center_comments/entities/help_center_comments.entity';
import { HelpCenterImage } from 'src/help_center_images/entities/help_center_image.entity';
import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

@Entity('help_center')
export class HelpCenter {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: HelpCenterStatus,
    default: HelpCenterStatus.PENDING,
  })
  status: HelpCenterStatus;

  @Column({ type: 'varchar', unique: true })
  ticketId: string;

  @Column()
  subject: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @OneToMany(() => HelpCenterComment, (message) => message.ticket)
  messages: HelpCenterComment[];

  @OneToMany(() => HelpCenterImage, (image) => image.ticket)
  images: HelpCenterImage[];

  @ManyToOne(() => User, (user) => user.help_centers, { onDelete: 'CASCADE' })
  user: User;
}
