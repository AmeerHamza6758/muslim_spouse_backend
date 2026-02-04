import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDefaultFeatures1768013000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if features already exist
    const existingFeatures = await queryRunner.query(`
      SELECT COUNT(*) as count FROM features
    `);

    if (Number(existingFeatures[0].count) > 0) {
      // Features already seeded, skip
      return;
    }

    // Insert default features one by one to handle conflicts
    const features = [
      {
        key: 'intros',
        name: 'Introductions',
        description: 'Send introduction messages to other users',
        is_count_based: true,
      },
      {
        key: 'ads',
        name: 'Advertisements',
        description: 'View and create advertisements',
        is_count_based: false,
      },
      {
        key: 'who_viewed_me',
        name: 'Who Viewed Me',
        description: 'See who has viewed your profile',
        is_count_based: false,
      },
      {
        key: 'who_likes_me',
        name: 'Who Likes Me',
        description: 'See who has liked your profile',
        is_count_based: false,
      },
      {
        key: 'advance_filter',
        name: 'Advanced Filters',
        description: 'Use advanced search and filter options',
        is_count_based: false,
      },
    ];

    for (const feature of features) {
      const exists = await queryRunner.query(`
        SELECT id FROM features WHERE key = $1
      `, [feature.key]);

      if (exists.length === 0) {
        await queryRunner.query(`
          INSERT INTO features (key, name, description, is_count_based, created_at, updated_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
        `, [
          feature.key,
          feature.name,
          feature.description,
          feature.is_count_based,
        ]);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove seeded features (soft delete)
    await queryRunner.query(`
      UPDATE features
      SET deleted_at = NOW()
      WHERE key IN ('intros', 'ads', 'who_viewed_me', 'who_likes_me', 'advance_filter')
      
    `);
  }
}
