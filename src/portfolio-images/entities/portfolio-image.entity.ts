import { User } from 'src/users/entities/user.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ImageAccessRequest } from './image-request-access.entity';

@Entity('portfolio_images')
export class PortfolioImage {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column()
  image_url: string;

  @Column()
  position: number;

  @Column({ default: true })
  is_locked: boolean;

  @ManyToOne(() => User, (user) => user.portfolio_images)
  @JoinColumn({ name: 'user_id' })
  user: User;


  @ManyToMany(() => User, (user) => user.image_viewer)
  image_viewer: User[];
  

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
