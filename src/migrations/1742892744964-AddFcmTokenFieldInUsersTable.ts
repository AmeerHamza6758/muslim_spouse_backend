import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddFcmTokenFieldInUsersTable1742892744964
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'fcm_token',
        type: 'text',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'fcm_token');
  }
}
