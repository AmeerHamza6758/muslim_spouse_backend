import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddedColumnsForSettings1769780296661 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn('settings', new TableColumn({
             name: 'meta_title',
            type: 'varchar',
            isNullable: true,
        }))

        await queryRunner.addColumn('settings', new TableColumn({
            name: 'meta_description',
            type: 'varchar',
            isNullable: true,
        }))

        await queryRunner.addColumn('settings', new TableColumn({
            name: 'meta_keywords',
            type: 'jsonb',
            isNullable: true,
            default: `'[]'::jsonb`,
        }))

          await queryRunner.addColumn('settings', new TableColumn({
            name: 'meta_tags',
            type: 'jsonb',
            isNullable: true,
            default: `'[]'::jsonb`,
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {

        await queryRunner.dropColumn('settings', 'meta_tags');
        await queryRunner.dropColumn('settings', 'meta_keywords');
        await queryRunner.dropColumn('settings', 'meta_description');
        await queryRunner.dropColumn('settings', 'meta_title');
    }

}
