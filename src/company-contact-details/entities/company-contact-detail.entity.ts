import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('company_contact_details')
export class CompanyContactDetail {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  email: string[];

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  phone: string[];

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  location: string[];

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'::jsonb" })
  business_hours: string[];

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

