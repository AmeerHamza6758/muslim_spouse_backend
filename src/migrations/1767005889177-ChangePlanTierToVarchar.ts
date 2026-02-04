import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangePlanTierToVarchar1767005889177 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if plans table exists
    const hasPlansTable = await queryRunner.hasTable('plans');
    if (!hasPlansTable) {
      return;
    }

    // Check if tier column exists and is enum type
    const table = await queryRunner.getTable('plans');
    const tierColumn = table?.findColumnByName('tier');
    
    if (!tierColumn) {
      return;
    }

    // Change tier column from enum to varchar(50)
    // Using USING clause to convert enum to text/varchar
    await queryRunner.query(`
      ALTER TABLE "plans" 
      ALTER COLUMN "tier" TYPE varchar(50) 
      USING "tier"::text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Note: We don't rollback to enum type since enums are only for DTOs, not database
    // The tier column remains as varchar(50) which matches the entity definition
    // If you need to rollback, you would need to manually handle it
  }
}

