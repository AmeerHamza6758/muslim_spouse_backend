import {
  MigrationInterface,
  QueryRunner,
  TableIndex,
} from 'typeorm';

export class UpdateBlogSlugIndexToPartial1765363080270
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('blogs', 'IDX_blogs_slug');

    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_blogs_slug" 
      ON "blogs" ("slug") 
      WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('blogs', 'IDX_blogs_slug');

    await queryRunner.createIndex(
      'blogs',
      new TableIndex({
        name: 'IDX_blogs_slug',
        columnNames: ['slug'],
        isUnique: true,
      }),
    );
  }
}

