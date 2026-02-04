import { Report } from 'src/reports/entities/report.entity';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';

@Entity('report_image')
export class ReportImage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('text', { nullable: true })
  image_url: string;

  @ManyToOne(() => Report, (report) => report.images, {
    onDelete: 'CASCADE',
  })
  report: Report;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
