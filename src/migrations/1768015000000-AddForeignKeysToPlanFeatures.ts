import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
} from 'typeorm';

export class AddForeignKeysToPlanFeatures1768015000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if foreign keys already exist by querying the actual foreign key relationships
    // Check for plan_id -> plans.id foreign key
    const planFkExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.table_name = 'plan_features'
          AND tc.constraint_type = 'FOREIGN KEY'
          AND kcu.column_name = 'plan_id'
          AND ccu.table_name = 'plans'
          AND ccu.column_name = 'id'
          AND tc.table_schema = 'public'
      )
    `);

    // Check for feature_id -> features.id foreign key
    const featureFkExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.table_name = 'plan_features'
          AND tc.constraint_type = 'FOREIGN KEY'
          AND kcu.column_name = 'feature_id'
          AND ccu.table_name = 'features'
          AND ccu.column_name = 'id'
          AND tc.table_schema = 'public'
      )
    `);

    if (!planFkExists[0].exists) {
      await queryRunner.createForeignKey(
        'plan_features',
        new TableForeignKey({
          columnNames: ['plan_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'plans',
          onDelete: 'CASCADE',
        }),
      );
    }

    if (!featureFkExists[0].exists) {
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Find and drop foreign keys
    const foreignKeys = await queryRunner.query(`
      SELECT constraint_name 
      FROM information_schema.table_constraints 
      WHERE table_name = 'plan_features' 
      AND constraint_type = 'FOREIGN KEY'
    `);

    for (const fk of foreignKeys) {
      await queryRunner.query(`
        ALTER TABLE "plan_features" 
        DROP CONSTRAINT IF EXISTS "${fk.constraint_name}"
      `);
    }
  }
}

