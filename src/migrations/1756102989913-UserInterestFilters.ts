import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateUserInterestFiltersTable1756102989913 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_interest_filters',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'userId',
            type: 'int',
          },
          {
            name: 'questionId',
            type: 'varchar',
          },
          {
            name: 'answerId',
            type: 'varchar',
          },
          {
            name: 'answerText',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'count',
            type: 'int',
            default: 1,
          },
        ],
      }),
      true,
    );

    // Check if foreign key already exists before creating it
    const table = await queryRunner.getTable('user_interest_filters');
    const foreignKeyExists = table?.foreignKeys.find(
      (fk) =>
        fk.columnNames.includes('userId') &&
        fk.referencedTableName === 'users' &&
        fk.referencedColumnNames.includes('id'),
    );

    if (!foreignKeyExists) {
      await queryRunner.createForeignKey(
        'user_interest_filters',
        new TableForeignKey({
          columnNames: ['userId'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'CASCADE',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_interest_filters');
  }
}
