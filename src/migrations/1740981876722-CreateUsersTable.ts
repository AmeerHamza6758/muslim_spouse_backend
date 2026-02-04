import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUsersTable1740981876722 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'serial',
            isPrimary: true,
          },
          {
            name: 'email',
            type: 'varchar',
          },
          {
            name: 'name',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'phone_number',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'dob',
            type: 'timestamp without time zone',
            isNullable: true,
          },
          {
            name: 'age',
            type: 'integer',
            default: 0,
          },
          {
            name: 'gender',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'profile_pic',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'location',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'lat',
            type: 'varchar',
            isNullable: true,
          },
          { name: 'long', type: 'varchar', isNullable: true },
          {
            name: 'coordinates',
            type: 'geometry',
            spatialFeatureType: 'Point',
            srid: 4326,
            isNullable: true,
          },
          {
            name: 'email_verified_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'phone_verified_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'status',
            type: 'boolean',
            default: true,
          },
          {
            name: 'password',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'isAdmin',
            type: 'boolean',
            default: false,
          },
          {
            name: 'my_ideal_spouse',
            type: 'varchar',
            length: '2000',
            isNullable: true,
          },
          {
            name: 'bio',
            type: 'varchar',
            length: '2000',
            isNullable: true,
          },
          {
            name: 'kyc_image',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'reset_password_token',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'reset_password_expires',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'height',
            type: 'integer',
            isNullable: true,
          },
          {
            name: 'video_intro',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'audio_intro',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'last_activity_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
        indices: [
          {
            name: 'IDX_USERS_IS_ADMIN',
            columnNames: ['isAdmin'],
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('users', 'IDX_USERS_IS_ADMIN');
    await queryRunner.dropTable('users');
  }
}
