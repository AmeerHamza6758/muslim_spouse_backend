import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddColumnIsDefaultFiltersInUser1747295298065
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'isDefaultFilters',
        type: 'boolean',
        isNullable: false,
        default: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'isDefaultFilters');
  }
}
