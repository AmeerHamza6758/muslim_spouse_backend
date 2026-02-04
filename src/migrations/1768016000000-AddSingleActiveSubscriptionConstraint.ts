import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSingleActiveSubscriptionConstraint1768016000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if unique index already exists
    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_subscriptions' 
        AND indexname = 'IDX_user_subscriptions_single_active'
      )
    `);

    if (!indexExists[0].exists) {
      // Create partial unique index to ensure only one active subscription per user
      await queryRunner.query(`
        CREATE UNIQUE INDEX "IDX_user_subscriptions_single_active" 
        ON "user_subscriptions" ("user_id") 
        WHERE "is_active" = true AND "deleted_at" IS NULL
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_subscriptions' 
        AND indexname = 'IDX_user_subscriptions_single_active'
      )
    `);

    if (indexExists[0].exists) {
      await queryRunner.query(`
        DROP INDEX "IDX_user_subscriptions_single_active"
      `);
    }
  }
}

