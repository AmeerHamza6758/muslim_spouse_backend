import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateQuestionAnswersTable1741863997581
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'question_answers',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'question_id',
            type: 'integer',
          },
          {
            name: 'answer_text',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'allows_input',
            type: 'boolean',
            default: false,
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
        indices: [
          {
            name: 'idx_question_answers_answer_text_fts',
            columnNames: ['answer_text'],
            isUnique: false,
            where: 'answer_text IS NOT NULL',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['question_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'questions',
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );

    await queryRunner.query(`
      CREATE INDEX idx_question_answers_answer_text_gin
      ON question_answers USING GIN (answer_text gin_trgm_ops);
    `);

    await queryRunner.query(`
      ALTER TABLE question_answers ADD COLUMN answer_text_tsv tsvector
      GENERATED ALWAYS AS (to_tsvector('english', answer_text)) STORED;
    `);

    await queryRunner.query(`
      CREATE INDEX idx_question_answers_answer_text_tsv
      ON question_answers USING GIN (answer_text_tsv);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_question_answers_answer_text_gin;`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_question_answers_answer_text_tsv;`,
    );
    await queryRunner.query(
      `ALTER TABLE question_answers DROP COLUMN answer_text_tsv;`,
    );
    const table = await queryRunner.getTable('question_answers');

    const questionForeignKey = table?.foreignKeys.find((fk) =>
      fk.columnNames.includes('question_id'),
    );
    if (questionForeignKey) {
      await queryRunner.dropForeignKey('question_answers', questionForeignKey);
    }

    await queryRunner.dropTable('question_answers');
  }
}
