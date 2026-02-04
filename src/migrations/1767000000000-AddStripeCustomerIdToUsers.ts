import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddStripeCustomerIdToUsers1767000000000
  implements MigrationInterface
{
  private readonly tableName = 'users';
  private readonly columnName = 'stripe_cust_id';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn(
      this.tableName,
      this.columnName,
    );

    if (!hasColumn) {
      await queryRunner.addColumn(
        this.tableName,
        new TableColumn({
          name: this.columnName,
          type: 'varchar',
          isNullable: true,
          isUnique: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn(
      this.tableName,
      this.columnName,
    );

    if (hasColumn) {
      await queryRunner.dropColumn(this.tableName, this.columnName);
    }
  }
}
