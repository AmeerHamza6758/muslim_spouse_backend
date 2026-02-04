import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateImageAccessRequestTable1744008561509
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'image_access_requests',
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
            name: 'owner_id',
            type: 'integer',
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['pending', 'rejected', 'approved'],
            default: "'pending'",
            isNullable: false,
            comment: 'pending, rejected, approved',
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
            columnNames: ['owner_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('image_access_requests');
    if (table?.foreignKeys) {
      await queryRunner.dropForeignKeys(
        'image_access_requests',
        table.foreignKeys,
      );
    }
    await queryRunner.dropTable('image_access_requests');
  }
}
