import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSubOrderInQuestionsTable1742364957032
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'questions',
      new TableColumn({
        name: 'sub_order',
        type: 'integer',
        default: 1,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('questions', 'sub_order');
  }
}
