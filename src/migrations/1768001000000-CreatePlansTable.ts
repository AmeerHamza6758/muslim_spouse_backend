import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
} from 'typeorm';

export class CreatePlansTable1768001000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for plan tier
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "plan_tier_enum" AS ENUM('free', 'essential', 'premium', 'elite');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    const tableExists = await queryRunner.hasTable('plans');
    
    if (!tableExists) {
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
              comment: 'Base price before discount',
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
    }

    const tierIndexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'plans' 
        AND indexname = 'IDX_plans_tier'
      )
    `);

    if (!tierIndexExists[0].exists) {
      await queryRunner.createIndex(
        'plans',
        new TableIndex({
          name: 'IDX_plans_tier',
          columnNames: ['tier'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }

    // Note: billing_period index will be created in a later migration after the column is added

    const isActiveIndexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'plans' 
        AND indexname = 'IDX_plans_is_active'
      )
    `);

    if (!isActiveIndexExists[0].exists) {
      await queryRunner.createIndex(
        'plans',
        new TableIndex({
          name: 'IDX_plans_is_active',
          columnNames: ['is_active'],
          where: '"deleted_at" IS NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('plans');
    await queryRunner.query('DROP TYPE IF EXISTS "plan_tier_enum"');
  }
}
