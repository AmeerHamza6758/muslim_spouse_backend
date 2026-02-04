import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddOauthProofInUsersTable1742362657134
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'oauth_proof',
        isNullable: true,
        type: 'varchar',
        length: '2000',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'oauth_proof');
  }
}
