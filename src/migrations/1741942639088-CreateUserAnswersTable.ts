import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUserAnswersTable1741942639088 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_answers',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'user_id',
            type: 'integer',
          },
          {
            name: 'question_id',
            type: 'integer',
          },
          {
            name: 'question_answer_id',
            type: 'integer',
            isNullable: true,
          },
          {
            name: 'answer_text',
            type: 'varchar',
            length: '500',
            isNullable: true,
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
            name: 'idx_user_answers_user_id',
            columnNames: ['user_id'],
          },
          {
            name: 'idx_user_answers_question_id',
            columnNames: ['question_id'],
          },
          {
            name: 'idx_user_answers_question_answer_id',
            columnNames: ['question_answer_id'],
          },
          {
            name: 'idx_user_answers_answer_text_fts',
            columnNames: ['answer_text'],
            isUnique: false,
            where: 'answer_text IS NOT NULL',
          },
        ],
        foreignKeys: [
          {
            name: 'fk_user_answers_user',
            columnNames: ['user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
          },
          {
            name: 'fk_user_answers_question',
            columnNames: ['question_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'questions',
            onDelete: 'CASCADE',
          },
          {
            name: 'fk_user_answers_question_answer',
            columnNames: ['question_answer_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'question_answers',
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );

    await queryRunner.query(`
      CREATE INDEX idx_user_answers_answer_text_gin
      ON user_answers USING GIN (answer_text gin_trgm_ops);
    `);

    await queryRunner.query(`
      ALTER TABLE user_answers ADD COLUMN answer_text_tsv tsvector
      GENERATED ALWAYS AS (to_tsvector('english', answer_text)) STORED;
    `);

    await queryRunner.query(`
      CREATE INDEX idx_user_answers_answer_text_tsv
      ON user_answers USING GIN (answer_text_tsv);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_user_answers_answer_text_gin;`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_user_answers_answer_text_tsv;`,
    );
    await queryRunner.query(
      `ALTER TABLE user_answers DROP COLUMN answer_text_tsv;`,
    );

    const table = await queryRunner.getTable('user_answers');
    const foreignKeys = table?.foreignKeys;
    if (foreignKeys && foreignKeys.length)
      await queryRunner.dropForeignKeys('user_answers', foreignKeys);
    await queryRunner.dropTable('user_answers');
  }
}
