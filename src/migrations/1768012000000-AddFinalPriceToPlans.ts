import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

export class AddFinalPriceToPlans1768012000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasFinalPrice = await queryRunner.hasColumn('plans', 'final_price');
    if (!hasFinalPrice) {
      await queryRunner.addColumn(
        'plans',
        new TableColumn({
          name: 'final_price',
          type: 'decimal',
          precision: 10,
          scale: 2,
          isNullable: true,
          comment: 'Calculated price after discount (for display only)',
        }),
      );

      // Calculate and set final_price for existing plans
      await queryRunner.query(`
        UPDATE plans
        SET final_price = price
        WHERE final_price IS NULL
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasFinalPrice = await queryRunner.hasColumn('plans', 'final_price');
    if (hasFinalPrice) {
      await queryRunner.dropColumn('plans', 'final_price');
    }
  }
}
