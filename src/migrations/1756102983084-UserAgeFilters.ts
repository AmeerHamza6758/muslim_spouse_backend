import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateUserAgeFiltersTable1756102983084 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_age_filters',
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
            name: 'ageRange',
            type: 'varchar',
            isNullable: false,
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
    const table = await queryRunner.getTable('user_age_filters');
    const foreignKeyExists = table?.foreignKeys.find(
      (fk) =>
        fk.columnNames.includes('userId') &&
        fk.referencedTableName === 'users' &&
        fk.referencedColumnNames.includes('id'),
    );

    if (!foreignKeyExists) {
      await queryRunner.createForeignKey(
        'user_age_filters',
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
    await queryRunner.dropTable('user_age_filters');
  }
}
