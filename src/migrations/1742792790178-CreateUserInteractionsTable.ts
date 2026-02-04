import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUserInteractionsTable1742792790178
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_interactions',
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
            name: 'target_user_id',
            type: 'integer',
          },
          {
            name: 'interaction_type',
            type: 'enum',
            enum: ['like', 'pass', 'visit'],
            isNullable: false,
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
            columnNames: ['user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['target_user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
          },
        ],
        indices: [
          {
            name: 'IDX_TARGET_USER',
            columnNames: ['target_user_id', 'interaction_type'],
          },
          {
            name: 'IDX_USER_INTERACTION',
            columnNames: ['user_id', 'interaction_type'],
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('user_interactions');
    const foreignKeys = table?.foreignKeys || [];
    for (const fk of foreignKeys) {
      await queryRunner.dropForeignKey('user_interactions', fk);
    }

    // Drop indexes
    await queryRunner.dropIndex('user_interactions', 'IDX_TARGET_USER');
    await queryRunner.dropIndex('user_interactions', 'IDX_USER_INTERACTION');

    // Drop the table
    await queryRunner.dropTable('user_interactions');
  }
}
