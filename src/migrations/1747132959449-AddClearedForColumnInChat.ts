import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddClearedForToChat1747132959449 implements MigrationInterface {
  name = 'AddClearedForToChat1747132959449';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "chats"
      ADD COLUMN "cleared_for" jsonb NOT NULL DEFAULT '[]';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "chats"
      DROP COLUMN "cleared_for";
    `);
  }
}
