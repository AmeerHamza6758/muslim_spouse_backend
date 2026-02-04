import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

export class DropPublishDateAndAddDeletedAtInBlogsTable1765362552636
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('blogs', 'publish_date');

    await queryRunner.addColumn(
      'blogs',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamp with time zone',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'blogs',
      new TableColumn({
        name: 'publish_date',
        type: 'timestamp with time zone',
        isNullable: true,
      }),
    );

    await queryRunner.dropColumn('blogs', 'deleted_at');
  }
}

