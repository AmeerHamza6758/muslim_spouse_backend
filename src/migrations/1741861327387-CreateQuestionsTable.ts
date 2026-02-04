import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateQuestionsTable1741861327387 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'questions',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'text',
            type: 'varchar',
            length: '150',
          },
          {
            name: 'title_id',
            type: 'integer',
          },
          {
            name: 'question_tag_id',
            type: 'integer',
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['multiple_choice', 'text'],
          },
          {
            name: 'prev_question_id',
            type: 'integer',
            isNullable: true,
          },
          {
            name: 'prev_question_answer_text',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'meta',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'order',
            type: 'integer',
            default: 1, // Default order value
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
        foreignKeys: [
          {
            columnNames: ['title_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'titles',
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['question_tag_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'question_tags',
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['prev_question_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'questions',
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('questions');

    const titleForeignKey = table?.foreignKeys.find((fk) =>
      fk.columnNames.includes('title_id'),
    );
    if (titleForeignKey) {
      await queryRunner.dropForeignKey('questions', titleForeignKey);
    }

    const prevQuestionForeignKey = table?.foreignKeys.find((fk) =>
      fk.columnNames.includes('prev_question_id'),
    );
    if (prevQuestionForeignKey) {
      await queryRunner.dropForeignKey('questions', prevQuestionForeignKey);
    }

    // Now drop the table
    await queryRunner.dropTable('questions');
  }
}
