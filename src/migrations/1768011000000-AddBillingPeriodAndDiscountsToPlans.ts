import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableIndex,
} from 'typeorm';

export class AddBillingPeriodAndDiscountsToPlans1768011000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for billing period
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "billing_period_enum" AS ENUM('day', 'week', 'month', 'year', 'lifetime');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Add billing_period column
    const hasBillingPeriod = await queryRunner.hasColumn('plans', 'billing_period');
    if (!hasBillingPeriod) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'billing_period',
          type: 'billing_period_enum',
          default: "'month'",
        }),
      );

      // Create index on billing_period after column is added
      const billingPeriodIndexExists = await queryRunner.query(`
        SELECT EXISTS (
          SELECT 1 
          FROM pg_indexes 
          WHERE schemaname = 'public' 
          AND tablename = 'plans' 
          AND indexname = 'IDX_plans_billing_period'
        )
      `);

      if (!billingPeriodIndexExists[0].exists) {
        await queryRunner.createIndex(
          'plans',
          new TableIndex({
            name: 'IDX_plans_billing_period',
            columnNames: ['billing_period'],
            where: '"deleted_at" IS NULL',
          }),
        );
      }
    }

    // Add interval_count column
    const hasIntervalCount = await queryRunner.hasColumn('plans', 'interval_count');
    if (!hasIntervalCount) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'interval_count',
          type: 'int',
          isNullable: true,
          default: 1,
        }),
      );
    }

    // Add discount_percentage column
    const hasDiscountPercentage = await queryRunner.hasColumn(
      'plans',
      'discount_percentage',
    );
    if (!hasDiscountPercentage) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'discount_percentage',
          type: 'decimal',
          precision: 5,
          scale: 2,
          isNullable: true,
          default: 0,
        }),
      );
    }

    // Add discount_valid_from column
    const hasDiscountValidFrom = await queryRunner.hasColumn(
      'plans',
      'discount_valid_from',
    );
    if (!hasDiscountValidFrom) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'discount_valid_from',
          type: 'timestamp with time zone',
          isNullable: true,
        }),
      );
    }

    // Add discount_valid_to column
    const hasDiscountValidTo = await queryRunner.hasColumn(
      'plans',
      'discount_valid_to',
    );
    if (!hasDiscountValidTo) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'discount_valid_to',
          type: 'timestamp with time zone',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns
    const hasDiscountValidTo = await queryRunner.hasColumn(
      'plans',
      'discount_valid_to',
    );
    if (hasDiscountValidTo) {
      await queryRunner.dropColumn('plans', 'discount_valid_to');
    }

    const hasDiscountValidFrom = await queryRunner.hasColumn(
      'plans',
      'discount_valid_from',
    );
    if (hasDiscountValidFrom) {
      await queryRunner.dropColumn('plans', 'discount_valid_from');
    }

    const hasIntervalCount = await queryRunner.hasColumn('plans', 'interval_count');
    if (hasIntervalCount) {
      await queryRunner.dropColumn('plans', 'interval_count');
    }

    const hasDiscountPercentage = await queryRunner.hasColumn(
      'plans',
      'discount_percentage',
    );
    if (hasDiscountPercentage) {
      await queryRunner.dropColumn('plans', 'discount_percentage');
    }

    // Drop index before dropping column
    const billingPeriodIndexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'plans' 
        AND indexname = 'IDX_plans_billing_period'
      )
    `);

    if (billingPeriodIndexExists[0].exists) {
      await queryRunner.dropIndex('plans', 'IDX_plans_billing_period');
    }

    const hasBillingPeriod = await queryRunner.hasColumn('plans', 'billing_period');
    if (hasBillingPeriod) {
      await queryRunner.dropColumn('plans', 'billing_period');
    }

    // Drop enum type
    await queryRunner.query('DROP TYPE IF EXISTS "billing_period_enum"');
  }
}
