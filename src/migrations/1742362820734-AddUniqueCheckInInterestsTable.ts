import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddUniqueCheckInInterestsTable1742362820734
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add Unique Index on 'name' column
    await queryRunner.changeColumn(
      'interests',
      'name',
      new TableColumn({
        name: 'name',
        type: 'varchar',
        length: '150',
        isUnique: true,
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restore original column without unique constraint
    await queryRunner.changeColumn(
      'interests',
      'name',
      new TableColumn({
        name: 'name',
        type: 'varchar',
        length: '150',
        isNullable: true,
      }),
    );
  }
}
