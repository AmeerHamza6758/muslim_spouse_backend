import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

export class AddIsCountBasedToFeatures1768008000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn(
      'features',
      'is_count_based',
    );

    if (!hasColumn) {
      await queryRunner.addColumn(
        'features',
        new TableColumn({
          name: 'is_count_based',
          type: 'boolean',
          default: false,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn(
      'features',
      'is_count_based',
    );

    if (hasColumn) {
      await queryRunner.dropColumn('features', 'is_count_based');
    }
  }
}
