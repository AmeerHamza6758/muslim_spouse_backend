import { User } from 'src/users/entities/user.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { REQUEST_STATUSES } from '@app/common';
@Entity('image_access_requests')
export class ImageAccessRequest {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => User, (user) => user.image_viewer)
  @JoinColumn({ name: 'user_id' })
  viewer: User;

  @ManyToOne(() => User, (user) => user.owner_image)
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({
    type: 'enum',
    enum: REQUEST_STATUSES,
    default: REQUEST_STATUSES.PENDING,
  })
  status: REQUEST_STATUSES;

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
