import {
  MigrationInterface,
  QueryRunner,
  TableIndex,
} from 'typeorm';

export class AddSubscriptionFeatureUserIndex1768010000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if index exists
    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature_user'
      )
    `);

    if (!indexExists[0].exists) {
      // Create primary index for fast queries: subscription_id + feature_id + user_id
      await queryRunner.createIndex(
        'user_feature_usage',
        new TableIndex({
          name: 'IDX_user_feature_usage_subscription_feature_user',
          columnNames: ['subscription_id', 'feature_id', 'user_id'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature_user'
      )
    `);

    if (indexExists[0].exists) {
      await queryRunner.dropIndex(
        'user_feature_usage',
        'IDX_user_feature_usage_subscription_feature_user',
      );
    }
  }
}
