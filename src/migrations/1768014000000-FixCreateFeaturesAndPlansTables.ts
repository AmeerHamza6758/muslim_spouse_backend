import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

export class FixCreateFeaturesAndPlansTables1768014000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create plan_tier_enum if it doesn't exist
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "plan_tier_enum" AS ENUM('free', 'essential', 'premium', 'elite');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Drop and recreate billing_period_enum with correct values
    await queryRunner.query(`
      DO $$ 
      BEGIN
        DROP TYPE IF EXISTS "billing_period_enum" CASCADE;
        CREATE TYPE "billing_period_enum" AS ENUM('day', 'week', 'month', 'year', 'lifetime');
      EXCEPTION
        WHEN OTHERS THEN null;
      END $$;
    `);

    // Create features table if it doesn't exist
    const featuresExists = await queryRunner.hasTable('features');
    if (!featuresExists) {
      await queryRunner.createTable(
        new Table({
          name: 'features',
          columns: [
            {
              name: 'id',
              type: 'serial',
              isPrimary: true,
            },
            {
              name: 'key',
              type: 'varchar',
              length: '100',
            },
            {
              name: 'name',
              type: 'varchar',
              length: '255',
            },
            {
              name: 'description',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'is_count_based',
              type: 'boolean',
              default: false,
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

      await queryRunner.createIndex(
        'features',
        new TableIndex({
          name: 'IDX_features_key',
          columnNames: ['key'],
          isUnique: true,
        }),
      );
    }

    // Create plans table if it doesn't exist
    const plansExists = await queryRunner.hasTable('plans');
    if (!plansExists) {
      await queryRunner.createTable(
        new Table({
          name: 'plans',
          columns: [
            {
              name: 'id',
              type: 'serial',
              isPrimary: true,
            },
            {
              name: 'tier',
              type: 'plan_tier_enum',
            },
            {
              name: 'name',
              type: 'varchar',
              length: '255',
              isUnique: true,
            },
            {
              name: 'description',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'price',
              type: 'decimal',
              precision: 10,
              scale: 2,
              default: 0,
            },
            {
              name: 'final_price',
              type: 'decimal',
              precision: 10,
              scale: 2,
              isNullable: true,
            },
            {
              name: 'is_active_show',
              type: 'boolean',
              default: true,
            },
            {
              name: 'is_active',
              type: 'boolean',
              default: true,
            },
            {
              name: 'billing_period',
              type: 'billing_period_enum',
              default: "'month'",
            },
            {
              name: 'interval_count',
              type: 'int',
              isNullable: true,
              default: 1,
            },
            {
              name: 'discount_percentage',
              type: 'decimal',
              precision: 5,
              scale: 2,
              isNullable: true,
              default: 0,
            },
            {
              name: 'discount_valid_from',
              type: 'timestamp with time zone',
              isNullable: true,
            },
            {
              name: 'discount_valid_to',
              type: 'timestamp with time zone',
              isNullable: true,
            },
            {
              name: 'stripe_price_id',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'stripe_product_id',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'stripe_coupon_id',
              type: 'varchar',
              length: '100',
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

      await queryRunner.createIndex(
        'plans',
        new TableIndex({
          name: 'IDX_plans_tier',
          columnNames: ['tier'],
          where: '"deleted_at" IS NULL',
        }),
      );

      await queryRunner.createIndex(
        'plans',
        new TableIndex({
          name: 'IDX_plans_billing_period',
          columnNames: ['billing_period'],
          where: '"deleted_at" IS NULL',
        }),
      );

      await queryRunner.createIndex(
        'plans',
        new TableIndex({
          name: 'IDX_plans_is_active',
          columnNames: ['is_active'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }

    // Create plan_features table if it doesn't exist
    const planFeaturesExists = await queryRunner.hasTable('plan_features');
    if (!planFeaturesExists) {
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

      await queryRunner.createIndex(
        'plan_features',
        new TableIndex({
          name: 'IDX_plan_features_plan_feature',
          columnNames: ['plan_id', 'feature_id'],
          isUnique: true,
        }),
      );

      // Create foreign keys if they don't exist
      const foreignKeys = await queryRunner.query(`
        SELECT constraint_name 
        FROM information_schema.table_constraints 
        WHERE table_name = 'plan_features' 
        AND constraint_type = 'FOREIGN KEY'
      `);

      const hasPlanFk = foreignKeys.some((fk: any) => 
        fk.constraint_name.includes('plan_id')
      );
      const hasFeatureFk = foreignKeys.some((fk: any) => 
        fk.constraint_name.includes('feature_id')
      );

      if (!hasPlanFk) {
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

      if (!hasFeatureFk) {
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // This is a fix migration, so down is a no-op
  }
}

