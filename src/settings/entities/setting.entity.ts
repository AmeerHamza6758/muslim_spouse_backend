import { IsOptional, IsString } from 'class-validator';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('settings')
export class Setting {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column()
  key: string;

  @Column()
  value: string;

 // Meta
 @IsOptional()
 @IsString()
  @Column({ type: "varchar", nullable: true })
  meta_title: string;

  @IsOptional()
 @IsString()
  @Column({ type: "varchar", nullable: true })
  meta_description: string;

  @IsOptional()
  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  meta_keywords: string[];

  @IsOptional()
  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  meta_tags: string[];
  
  // @IsOptional()
  // @Column({ type: 'varchar', length: 255 })
  // slug: string;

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
}
