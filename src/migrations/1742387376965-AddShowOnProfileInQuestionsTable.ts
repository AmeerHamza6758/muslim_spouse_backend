import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddShowOnProfileInQuestionsTable1742387376965
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'questions',
      new TableColumn({
        name: 'show_on_profile',
        type: 'boolean',
        default: false,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('questions', 'show_on_profile');
  }
}
