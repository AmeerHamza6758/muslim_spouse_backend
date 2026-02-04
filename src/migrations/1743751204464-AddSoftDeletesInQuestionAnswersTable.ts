import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSoftDeletesInQuestionAnswersTable1743751204464
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        ALTER TABLE question_answers ADD COLUMN deleted_at TIMESTAMP;
      `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        ALTER TABLE question_answers DROP COLUMN deleted_at;
      `);
  }
}
