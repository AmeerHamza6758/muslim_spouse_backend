import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPhoneToContactUsTable1765185421165
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'contact_us',
      new TableColumn({
        name: 'phone',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('contact_us', 'phone');
  }
}

