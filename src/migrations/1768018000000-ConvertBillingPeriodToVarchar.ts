import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

export class ConvertBillingPeriodToVarchar1768018000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if billing_period column exists
    const hasBillingPeriod = await queryRunner.hasColumn('plans', 'billing_period');

    if (hasBillingPeriod) {
      // Check if it's currently an enum type
      const columnInfo = await queryRunner.query(`
        SELECT 
          data_type,
          udt_name
        FROM information_schema.columns
        WHERE table_name = 'plans'
          AND column_name = 'billing_period'
          AND table_schema = 'public'
      `);

      const isEnum = columnInfo.length > 0 && columnInfo[0].udt_name === 'billing_period_enum';

      if (isEnum) {
        // Convert enum to varchar by:
        // 1. Drop the index if it exists
        // 2. Create a temporary varchar column
        // 3. Copy data from enum column
        // 4. Drop enum column
        // 5. Rename varchar column
        // 6. Recreate the index

        // Drop the index if it exists
        const indexExists = await queryRunner.query(`
          SELECT EXISTS (
            SELECT 1 
            FROM pg_indexes 
            WHERE schemaname = 'public' 
            AND tablename = 'plans' 
            AND indexname = 'IDX_plans_billing_period'
          )
        `);

        if (indexExists[0].exists) {
          await queryRunner.query(`
            DROP INDEX IF EXISTS "IDX_plans_billing_period"
          `);
        }

        // Add temporary varchar column
        await queryRunner.addColumn(
          'plans',
          new TableColumn({
            name: 'billing_period_temp',
            type: 'varchar',
            length: '20',
            isNullable: true,
          }),
        );

        // Copy data from enum to varchar (cast enum to text)
        await queryRunner.query(`
          UPDATE plans
          SET billing_period_temp = billing_period::text
          WHERE billing_period IS NOT NULL
        `);

        // Set default for NULL values
        await queryRunner.query(`
          UPDATE plans
          SET billing_period_temp = 'month'
          WHERE billing_period_temp IS NULL
        `);

        // Drop the old enum column
        await queryRunner.dropColumn('plans', 'billing_period');

        // Rename temp column to billing_period
        await queryRunner.query(`
          ALTER TABLE plans
          RENAME COLUMN billing_period_temp TO billing_period
        `);

        // Set NOT NULL constraint and default
        await queryRunner.query(`
          ALTER TABLE plans
          ALTER COLUMN billing_period SET DEFAULT 'month',
          ALTER COLUMN billing_period SET NOT NULL
        `);

        // Recreate the index
        await queryRunner.query(`
          CREATE INDEX IF NOT EXISTS "IDX_plans_billing_period"
          ON "plans" ("billing_period")
          WHERE "deleted_at" IS NULL
        `);
      } else {
        // Column exists but is not enum, just ensure it's varchar with correct constraints
        await queryRunner.query(`
          ALTER TABLE plans
          ALTER COLUMN billing_period TYPE varchar(20),
          ALTER COLUMN billing_period SET DEFAULT 'month',
          ALTER COLUMN billing_period SET NOT NULL
        `);
      }
    } else {
      // Column doesn't exist, add it as varchar
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'billing_period',
          type: 'varchar',
          length: '20',
          isNullable: false,
          default: "'month'",
        }),
      );

      // Create index on billing_period
      const indexExists = await queryRunner.query(`
        SELECT EXISTS (
          SELECT 1 
          FROM pg_indexes 
          WHERE schemaname = 'public' 
          AND tablename = 'plans' 
          AND indexname = 'IDX_plans_billing_period'
        )
      `);

      if (!indexExists[0].exists) {
        await queryRunner.query(`
          CREATE INDEX "IDX_plans_billing_period"
          ON "plans" ("billing_period")
          WHERE "deleted_at" IS NULL
        `);
      }
    }

    // Drop the enum type if it exists (only if no other columns use it)
    const enumInUse = await queryRunner.query(`
      SELECT COUNT(*) as count
      FROM information_schema.columns
      WHERE udt_name = 'billing_period_enum'
        AND table_schema = 'public'
    `);

    if (enumInUse[0].count === '0') {
      await queryRunner.query(`
        DROP TYPE IF EXISTS "billing_period_enum"
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Check if billing_period column exists
    const hasBillingPeriod = await queryRunner.hasColumn('plans', 'billing_period');

    if (hasBillingPeriod) {
      // Check if enum type exists
      const enumExists = await queryRunner.query(`
        SELECT EXISTS (
          SELECT 1
          FROM pg_type
          WHERE typname = 'billing_period_enum'
        )
      `);

      // Create enum type if it doesn't exist
      if (!enumExists[0].exists) {
        await queryRunner.query(`
          CREATE TYPE "billing_period_enum" AS ENUM('day', 'week', 'month', 'year', 'lifetime')
        `);
      }

      // Convert varchar back to enum
      // 1. Create temporary enum column
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'billing_period_temp',
          type: 'billing_period_enum',
          isNullable: true,
        }),
      );

      // 2. Copy and cast data from varchar to enum
      await queryRunner.query(`
        UPDATE plans
        SET billing_period_temp = billing_period::billing_period_enum
        WHERE billing_period IS NOT NULL
          AND billing_period IN ('day', 'week', 'month', 'year', 'lifetime')
      `);

      // 3. Set default for invalid or NULL values
      await queryRunner.query(`
        UPDATE plans
        SET billing_period_temp = 'month'::billing_period_enum
        WHERE billing_period_temp IS NULL
      `);

      // 4. Drop varchar column
      await queryRunner.dropColumn('plans', 'billing_period');

      // 5. Rename enum column
      await queryRunner.query(`
        ALTER TABLE plans
        RENAME COLUMN billing_period_temp TO billing_period
      `);

      // 6. Set NOT NULL and default
      await queryRunner.query(`
        ALTER TABLE plans
        ALTER COLUMN billing_period SET DEFAULT 'month'::billing_period_enum,
        ALTER COLUMN billing_period SET NOT NULL
      `);
    }
  }
}

