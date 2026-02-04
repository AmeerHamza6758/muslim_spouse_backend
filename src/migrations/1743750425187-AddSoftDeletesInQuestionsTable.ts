import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSoftDeletesInQuestionsTable1743750425187
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'questions',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamp',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('questions', 'deleted_at');
  }
}
