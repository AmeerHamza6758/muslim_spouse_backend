import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('stripe_webhook_events')
@Unique(['stripe_event_id'])
export class StripeWebhookEvent {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'varchar', length: 255, unique: true, name: 'stripe_event_id' })
  stripe_event_id: string; // Stripe event ID for idempotency

  @Column({ type: 'varchar', length: 100 })
  event_type: string; // e.g., 'customer.subscription.updated'

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripe_subscription_id: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripe_customer_id: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripe_invoice_id: string | null;

  @Column({ type: 'boolean', default: false, name: 'processed' })
  processed: boolean;

  @Column({ type: 'text', nullable: true })
  error_message: string | null;

  @Column({ type: 'int', default: 0, name: 'retry_count' })
  retry_count: number;

  @CreateDateColumn({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;
}

