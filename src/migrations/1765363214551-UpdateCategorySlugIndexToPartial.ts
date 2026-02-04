import {
  MigrationInterface,
  QueryRunner,
  TableIndex,
} from 'typeorm';

export class UpdateCategorySlugIndexToPartial1765363214551
  implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const partialIndexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'categories' 
        AND indexname = 'IDX_categories_slug'
        AND indexdef LIKE '%WHERE "deleted_at" IS NULL%'
      )
    `);

    if (partialIndexExists[0].exists) {
      return;
    }

    const oldIndexExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'categories' 
        AND indexname = 'IDX_categories_slug'
      )
    `);

    if (oldIndexExists[0].exists) {
      await queryRunner.dropIndex('categories', 'IDX_categories_slug');
    }

    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_categories_slug" 
      ON "categories" ("slug") 
      WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('categories', 'IDX_categories_slug');

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'IDX_categories_slug',
        columnNames: ['slug'],
        isUnique: true,
      }),
    );
  }
}

