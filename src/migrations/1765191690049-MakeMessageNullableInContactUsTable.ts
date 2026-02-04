import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class MakeMessageNullableInContactUsTable1765191690049
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.changeColumn(
      'contact_us',
      'message',
      new TableColumn({
        name: 'message',
        type: 'text',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.changeColumn(
      'contact_us',
      'message',
      new TableColumn({
        name: 'message',
        type: 'text',
        isNullable: false,
      }),
    );
  }
}

