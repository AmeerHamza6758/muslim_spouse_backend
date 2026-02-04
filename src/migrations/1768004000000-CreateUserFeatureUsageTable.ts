import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateUserFeatureUsageTable1768004000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('user_feature_usage');
    
    if (!tableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'user_feature_usage',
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
              name: 'feature_id',
              type: 'int',
            },
            {
              name: 'usage_count',
              type: 'int',
              default: 1,
            },
            {
              name: 'usage_month',
              type: 'int',
            },
            {
              name: 'usage_year',
              type: 'int',
            },
            {
              name: 'metadata',
              type: 'jsonb',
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
        'user_feature_usage',
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        'user_feature_usage',
        new TableForeignKey({
          columnNames: ['feature_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'features',
          onDelete: 'CASCADE',
        }),
      );
    }

    const index1Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_user_feature_month_year'
      )
    `);

    if (!index1Exists[0].exists) {
      await queryRunner.createIndex(
        'user_feature_usage',
        new TableIndex({
          name: 'IDX_user_feature_usage_user_feature_month_year',
          columnNames: ['user_id', 'feature_id', 'usage_month', 'usage_year'],
          where: 'deleted_at IS NULL',
        }),
      );
    }

    const index2Exists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_feature_usage' 
        AND indexname = 'IDX_user_feature_usage_user_month_year'
      )
    `);

    if (!index2Exists[0].exists) {
      await queryRunner.createIndex(
        'user_feature_usage',
        new TableIndex({
          name: 'IDX_user_feature_usage_user_month_year',
          columnNames: ['user_id', 'usage_month', 'usage_year'],
          where: 'deleted_at IS NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_feature_usage');
  }
}
