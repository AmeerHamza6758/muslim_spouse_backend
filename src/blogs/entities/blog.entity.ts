import { BlogStatus } from '@app/common';
import { Category } from 'src/categories/entities/category.entity';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('blogs')
@Index(['slug'], { unique: true, where: '"deleted_at" IS NULL' })
export class Blog {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => Category, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  excerpt: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cover_image: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  alt_img: string;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  tags: string[];

  @Column({
    type: 'enum',
    enum: BlogStatus,
    default: BlogStatus.DRAFT,
  })
  status: BlogStatus;

  @Column({ type: 'int', default: 0 })
  read_time: number;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
  })
  published_at: Date | null;

  // Meta
  @Column({ type: "varchar", nullable: true })
  meta_title: string;
  @Column({ type: "varchar", nullable: true })
  meta_description: string;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  meta_keywords: string[];

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  meta_tags: string[];

  @Column({ type: 'varchar', length: 255 })
  slug: string;

  // Timestamps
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

  @DeleteDateColumn({
    type: 'timestamp with time zone',
  })
  deleted_at: Date;
}

