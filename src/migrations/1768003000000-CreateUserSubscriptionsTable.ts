import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateUserSubscriptionsTable1768003000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for subscription status
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "subscription_status_enum" AS ENUM('active', 'cancelled', 'expired', 'pending');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    const tableExists = await queryRunner.hasTable('user_subscriptions');
    
    if (!tableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'user_subscriptions',
          columns: [
            {
              name: 'id',
              type: 'serial',
              isPrimary: true,
            },
            {
              name: 'user_id',
              type: 'int',
            },
            {
              name: 'plan_id',
              type: 'int',
            },
            {
              name: 'status',
              type: 'subscription_status_enum',
              default: "'active'",
            },
            {
              name: 'is_active',
              type: 'boolean',
              default: true,
            },
            {
              name: 'start_date',
              type: 'timestamp with time zone',
            },
            {
              name: 'end_date',
              type: 'timestamp with time zone',
              isNullable: true,
            },
            {
              name: 'cancelled_at',
              type: 'timestamp with time zone',
              isNullable: true,
            },
            {
              name: 'stripe_subscription_id',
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
              name: 'created_at',
              type: 'timestamp with time zone',
              default: 'now()',
            },
            {
              name: 'updated_at',
              type: 'timestamp with time zone',
              default: 'now()',
            },
            {
              name: 'deleted_at',
              type: 'timestamp with time zone',
              isNullable: true,
            },
          ],
        }),
        true,
      );

      await queryRunner.createForeignKey(
        'user_subscriptions',
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        'user_subscriptions',
        new TableForeignKey({
          columnNames: ['plan_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'plans',
          onDelete: 'RESTRICT',
        }),
      );
    }

    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_subscriptions' 
        AND indexname = 'IDX_user_subscriptions_user_active'
      )
    `);

    if (!indexExists[0].exists) {
      await queryRunner.createIndex(
        'user_subscriptions',
        new TableIndex({
          name: 'IDX_user_subscriptions_user_active',
          columnNames: ['user_id', 'is_active'],
          where: 'deleted_at IS NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_subscriptions');
    await queryRunner.query('DROP TYPE IF EXISTS "subscription_status_enum"');
  }
}
