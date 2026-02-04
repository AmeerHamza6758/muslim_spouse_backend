import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class AddSubscriptionIdToUserFeatureUsage1768009000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if column already exists
    const hasColumn = await queryRunner.hasColumn(
      'user_feature_usage',
      'subscription_id',
    );

    if (!hasColumn) {
      // Add subscription_id column
      await queryRunner.addColumn(
        'user_feature_usage',
        new TableColumn({
          name: 'subscription_id',
          type: 'int',
          isNullable: true,
        }),
      );

      // Create foreign key to user_subscriptions
      await queryRunner.createForeignKey(
        'user_feature_usage',
        new TableForeignKey({
          columnNames: ['subscription_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'user_subscriptions',
          onDelete: 'CASCADE',
        }),
      );
    }

    // Create index for subscription_id + feature_id + user_id (primary index for fast queries)
    const index1Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature_user'
      )
    `);

    if (!index1Exists[0].exists) {
      await queryRunner.createIndex(
        'user_feature_usage',
        new TableIndex({
          name: 'IDX_user_feature_usage_subscription_feature_user',
          columnNames: ['subscription_id', 'feature_id', 'user_id'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }

    // Create index for subscription_id + feature_id (alternative query pattern)
    const index2Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature'
      )
    `);

    if (!index2Exists[0].exists) {
      await queryRunner.createIndex(
        'user_feature_usage',
        new TableIndex({
          name: 'IDX_user_feature_usage_subscription_feature',
          columnNames: ['subscription_id', 'feature_id'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    const index1Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature_user'
      )
    `);

    if (index1Exists[0].exists) {
      await queryRunner.dropIndex(
        'user_feature_usage',
        'IDX_user_feature_usage_subscription_feature_user',
      );
    }

    const index2Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_subscription_feature'
      )
    `);

    if (index2Exists[0].exists) {
      await queryRunner.dropIndex(
        'user_feature_usage',
        'IDX_user_feature_usage_subscription_feature',
      );
    }

    // Drop foreign key
    const table = await queryRunner.getTable('user_feature_usage');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('subscription_id') !== -1,
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('user_feature_usage', foreignKey);
    }

    // Drop column
    const hasColumn = await queryRunner.hasColumn(
      'user_feature_usage',
      'subscription_id',
    );
    if (hasColumn) {
      await queryRunner.dropColumn('user_feature_usage', 'subscription_id');
    }
  }
}
