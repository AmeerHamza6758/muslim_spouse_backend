import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
} from 'typeorm';

export class CreateStripeWebhookEventsTable1768017000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('stripe_webhook_events');

    if (!tableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'stripe_webhook_events',
          columns: [
            {
              name: 'id',
              type: 'serial',
              isPrimary: true,
            },
            {
              name: 'stripe_event_id',
              type: 'varchar',
              length: '255',
              isUnique: true,
            },
            {
              name: 'event_type',
              type: 'varchar',
              length: '100',
            },
            {
              name: 'stripe_subscription_id',
              type: 'varchar',
              length: '255',
              isNullable: true,
            },
            {
              name: 'stripe_customer_id',
              type: 'varchar',
              length: '255',
              isNullable: true,
            },
            {
              name: 'stripe_invoice_id',
              type: 'varchar',
              length: '255',
              isNullable: true,
            },
            {
              name: 'processed',
              type: 'boolean',
              default: false,
            },
            {
              name: 'error_message',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'retry_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'created_at',
              type: 'timestamp with time zone',
              default: 'now()',
            },
          ],
        }),
        true,
      );

      // Create index for faster lookups
      await queryRunner.createIndex(
        'stripe_webhook_events',
        new TableIndex({
          name: 'IDX_stripe_webhook_events_stripe_event_id',
          columnNames: ['stripe_event_id'],
          isUnique: true,
        }),
      );

      await queryRunner.createIndex(
        'stripe_webhook_events',
        new TableIndex({
          name: 'IDX_stripe_webhook_events_processed',
          columnNames: ['processed'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('stripe_webhook_events');

    if (tableExists) {
      await queryRunner.dropTable('stripe_webhook_events');
    }
  }
}

