import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddIsLockedInPortfolioImagesTable1744005362976
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'portfolio_images',
      new TableColumn({
        name: 'is_locked',
        type: 'boolean',
        default: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('portfolio_images', 'is_locked');
  }
}
