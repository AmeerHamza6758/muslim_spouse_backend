import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreatePortfolioImagesTable1741341975845
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'portfolio_images',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'image_url',
            type: 'varchar',
          },
          {
            name: 'position',
            type: 'integer',
          },
          {
            name: 'user_id',
            type: 'integer',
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
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('portfolio_images');
    if (table?.foreignKeys) {
      await queryRunner.dropForeignKeys('portfolio_images', table.foreignKeys);
    }
    await queryRunner.dropTable('portfolio_images');
  }
}
