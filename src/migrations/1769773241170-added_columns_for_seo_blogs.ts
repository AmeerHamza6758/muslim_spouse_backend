import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddedColumnsForSeoBlogs1769773241170 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
         await queryRunner.addColumn('blogs', new TableColumn({
            name: 'meta_title',
            type: 'varchar',
            isNullable: true,
        }));

        await queryRunner.addColumn('blogs', new TableColumn({
            name: 'meta_description',
            type: 'varchar',
            isNullable: true,
        }));

        await queryRunner.addColumn('blogs', new TableColumn({
            name: 'meta_keywords',
            type: 'jsonb',
            isNullable: true,
            default: `'[]'::jsonb`,
        }));
        await queryRunner.addColumn('blogs', new TableColumn({
            name: 'meta_tags',
            type: 'jsonb',
            isNullable: true,
            default: `'[]'::jsonb`,
        }));

        await queryRunner.addColumn('blogs', new TableColumn({
            name: 'alt_img',
            type: 'varchar',
            length: '100',
            isNullable: true,
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
         await queryRunner.dropColumn('blogs', 'alt_img');
        await queryRunner.dropColumn('blogs', 'meta_tags');
        await queryRunner.dropColumn('blogs', 'meta_keywords');
        await queryRunner.dropColumn('blogs', 'meta_description');
        await queryRunner.dropColumn('blogs', 'meta_title');
    }

}
