import {
    MigrationInterface,
    QueryRunner,
    TableIndex,
    TableColumn,
} from 'typeorm';

export class AddUniqueConstraintToCategoryName1765361329722
    implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            'categories',
            new TableColumn({
                name: 'deleted_at',
                type: 'timestamp with time zone',
                isNullable: true,
            }),
        );

        const duplicates = await queryRunner.query(`
      SELECT name, array_agg(id ORDER BY id) as ids
      FROM categories
      WHERE deleted_at IS NULL
      GROUP BY name
      HAVING COUNT(*) > 1
    `);

        for (const duplicate of duplicates) {
            const ids = duplicate.ids;
            for (let i = 1; i < ids.length; i++) {
                const categoryId = ids[i];
                const originalName = duplicate.name;
                const newName = `${originalName} (${categoryId})`;

                await queryRunner.query(`
          UPDATE categories 
          SET name = $1 
          WHERE id = $2
        `, [newName, categoryId]);
            }
        }


        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_categories_name" 
      ON "categories" ("name") 
      WHERE "deleted_at" IS NULL
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex('categories', 'IDX_categories_name');
        await queryRunner.dropColumn('categories', 'deleted_at');
    }
}

