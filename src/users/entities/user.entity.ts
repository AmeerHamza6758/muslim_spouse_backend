import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  OneToMany,
  Point,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserOtp } from './user-otp.entity';
import { PortfolioImage } from 'src/portfolio-images/entities/portfolio-image.entity';
import { Interest } from 'src/interests/entities/interest.entity';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { UserInteraction } from 'src/swipe/entities/user-interactions.entity';
import { Chat } from 'src/chats/entities/chat.entity';
import { ChatMessage } from 'src/chats/entities/chat-message.entity';
import { Report } from 'src/reports/entities/report.entity';
import { Notification } from 'src/notifications/entities/notification.entity';
import { Block } from 'src/chats/entities/block.entity';
import { UserFilter } from 'src/user-filters/entities/user-filter.entity';
import { ImageAccessRequest } from 'src/portfolio-images/entities/image-request-access.entity';
import { HelpCenter } from 'src/help_center/entities/help_center.entity';
import { HelpCenterComment } from 'src/help_center_comments/entities/help_center_comments.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'boolean', default: 0 })
  isAdmin: boolean;

  @Column({ nullable: true })
  name: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  password?: string;

  @Column({ nullable: true, type: 'varchar', length: 2000 })
  oauth_proof?: string | null;

  @Column()
  phone_number: string;

  @Column({ nullable: true, unique: true })
  stripe_cust_id?: string;

  @Column({ nullable: true, type: 'timestamp without time zone' })
  dob: Date;

  @Column({ nullable: true })
  gender: string;

  @Column({ default: 0 })
  age: number;

  @Column({ nullable: true, type: 'varchar' })
  reset_password_token?: string | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  reset_password_expires?: Date | null;

  @Column({ nullable: true })
  height?: number;

  @Column({ nullable: true })
  video_intro?: string;

  @Column({ nullable: true })
  audio_intro?: string;

  @Column({ nullable: true })
  kyc_image?: string;

  @Column({ nullable: true, length: 2000 })
  bio?: string;

  @Column({ nullable: true, length: 2000 })
  my_ideal_spouse?: string;

  @Column({ nullable: true })
  profile_pic?: string;

  @Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  lat: string;

  @Column({ nullable: true })
  long: string;

  @Column({ type: 'varchar', nullable: true })
  fcm_token?: string | null;

  @Column({ default: true })
  status: boolean;

  @Column({ default: true })
  isDefaultFilters: boolean;

  @Column({ nullable: true })
  email_verified_at: Date;

  @Column({ nullable: true })
  phone_verified_at: Date;

  @Column('geometry', {
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  @Index({ spatial: true })
  coordinates: Point;

  @Column({ nullable: true, type: 'timestamp with time zone' })
  last_activity_at: Date;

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

  @OneToMany(() => UserOtp, (userOtp) => userOtp.user)
  otps: UserOtp[];

  @OneToMany(() => Chat, (chat) => chat.user1)
  user1: Chat[];

  @OneToMany(() => Chat, (chat) => chat.user2)
  user2: Chat[];

  @OneToMany(() => PortfolioImage, (images) => images.user)
  portfolio_images: PortfolioImage[];

  @OneToMany(() => UserAnswer, (answers) => answers.user)
  answers: UserAnswer[];

  @ManyToMany(() => Interest, (interest) => interest.users)
  @JoinTable({
    name: 'user_interests',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'interest_id', referencedColumnName: 'id' },
  })
  interests: Interest[];

  @OneToMany(() => UserInteraction, (interaction) => interaction.user)
  sentInteractions: UserInteraction[];

  @OneToMany(() => UserInteraction, (interaction) => interaction.targetUser)
  receivedInteractions: UserInteraction[];

  @OneToMany(() => ChatMessage, (chatMessage) => chatMessage.sender)
  messages: ChatMessage[];

  @OneToMany(() => Report, (report) => report.reportedUser)
  reportedUser: Report[];

  @OneToMany(() => Report, (report) => report.reportedBy)
  reportedBy: Report[];

  @OneToMany(() => Notification, (notification) => notification.recipient)
  receivedNotifications: Notification[];

  @OneToMany(() => Notification, (notification) => notification.sender)
  sentNotifications: Notification[];

  @OneToMany(() => Block, (block) => block.blocker)
  blockedUsers: Block[];

  @OneToMany(() => Block, (block) => block.blockedUser)
  blockedBy: Block[];

  @OneToMany(() => UserFilter, (filters) => filters.user)
  filters: UserFilter[];

  @OneToMany(() => ImageAccessRequest, (owner_image) => owner_image.owner)
  owner_image: ImageAccessRequest[];

  @OneToMany(() => ImageAccessRequest, (owner_image) => owner_image.viewer)
  image_viewer: ImageAccessRequest[];

  @OneToMany(() => HelpCenter, (help_center) => help_center.user)
  help_centers: HelpCenter[];

  @OneToMany(() => HelpCenterComment, (message) => message.user)
  helpCenterComments: HelpCenterComment[];
}
