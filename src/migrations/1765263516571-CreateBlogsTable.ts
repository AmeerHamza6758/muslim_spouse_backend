import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateBlogsTable1765263516571 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'blogs',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'category_id',
            type: 'int',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'slug',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'excerpt',
            type: 'text',
          },
          {
            name: 'content',
            type: 'text',
          },
          {
            name: 'cover_image',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'tags',
            type: 'jsonb',
            isNullable: true,
            default: "'[]'::jsonb",
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['draft', 'published'],
            default: "'draft'",
          },
          {
            name: 'read_time',
            type: 'int',
            default: 0,
          },
          {
            name: 'publish_date',
            type: 'timestamp with time zone',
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
      }),
      true,
    );

    // Create unique index on slug
    await queryRunner.createIndex(
      'blogs',
      new TableIndex({
        name: 'IDX_blogs_slug',
        columnNames: ['slug'],
        isUnique: true,
      }),
    );

    // Create foreign key to categories
    await queryRunner.createForeignKey(
      'blogs',
      new TableForeignKey({
        columnNames: ['category_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'categories',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('blogs');
  }
}

