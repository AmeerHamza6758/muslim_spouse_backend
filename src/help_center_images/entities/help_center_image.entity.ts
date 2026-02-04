import { HelpCenter } from 'src/help_center/entities/help_center.entity';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';

@Entity('help_center_image')
export class HelpCenterImage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('text', { nullable: true })
  image_url: string;

  @ManyToOne(() => HelpCenter, (helpCenter) => helpCenter.messages, {
    onDelete: 'CASCADE',
  })
  ticket: HelpCenter;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
