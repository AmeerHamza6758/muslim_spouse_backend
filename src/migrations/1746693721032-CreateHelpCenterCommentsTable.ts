import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class AddedNewTableHelpCenterMessages1746693721032
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'help_centre_comment',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'message',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'imageUrl',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'userId',
            type: 'int',
          },
          {
            name: 'ticketId',
            type: 'int',
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
    );

    await queryRunner.createForeignKey(
      'help_centre_comment',
      new TableForeignKey({
        columnNames: ['ticketId'],
        referencedTableName: 'help_center',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'help_centre_comment',
      new TableForeignKey({
        columnNames: ['userId'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('help_centre_comment');
    if (table) {
      const ticketForeignKey = table.foreignKeys.find((fk) =>
        fk.columnNames.includes('ticketId'),
      );
      const userForeignKey = table.foreignKeys.find((fk) =>
        fk.columnNames.includes('userId'),
      );

      if (ticketForeignKey) {
        await queryRunner.dropForeignKey(
          'help_centre_comment',
          ticketForeignKey,
        );
      }

      if (userForeignKey) {
        await queryRunner.dropForeignKey('help_centre_comment', userForeignKey);
      }
      await queryRunner.dropTable('help_centre_comment');
    }
  }
}
