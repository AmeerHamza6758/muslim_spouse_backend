import { registerAs } from '@nestjs/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import 'dotenv/config';

export const config: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT !== undefined ? Number(process.env.DB_PORT) : 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  logging: true,
  migrationsTableName: 'migrations',
  migrationsRun: false,
};

// register for migrations
export default registerAs('typeorm', () => config);
// create data source
export const connectionSource = new DataSource(config);
