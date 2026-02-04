import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreatePlanFeaturesTable1768002000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('plan_features');
    
    if (!tableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'plan_features',
          columns: [
            {
              name: 'id',
              type: 'serial',
              isPrimary: true,
            },
            {
              name: 'plan_id',
              type: 'int',
            },
            {
              name: 'feature_id',
              type: 'int',
            },
            {
              name: 'intros_count',
              type: 'int',
              isNullable: true,
            },
            {
              name: 'enabled',
              type: 'boolean',
              default: true,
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
          ],
        }),
        true,
      );

      await queryRunner.createForeignKey(
        'plan_features',
        new TableForeignKey({
          columnNames: ['plan_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'plans',
          onDelete: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        'plan_features',
        new TableForeignKey({
          columnNames: ['feature_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'features',
          onDelete: 'CASCADE',
        }),
      );
    }

    const indexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'plan_features' 
        AND indexname = 'IDX_plan_features_plan_feature'
      )
    `);

    if (!indexExists[0].exists) {
      await queryRunner.createIndex(
        'plan_features',
        new TableIndex({
          name: 'IDX_plan_features_plan_feature',
          columnNames: ['plan_id', 'feature_id'],
          isUnique: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('plan_features');
  }
}
