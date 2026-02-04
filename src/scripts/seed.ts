import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { Logger } from '@nestjs/common';
import { DatabaseSeeder } from './database-seeder';

async function bootstrap() {
  const logger = new Logger('SeedScript');

  try {
    logger.log('Starting database seeding...');
    const app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn', 'log'],
    });

    const seeder = app.get(DatabaseSeeder);
    await seeder.run();
    await app.close();

    logger.log('Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Database seeding failed:', error);
    process.exit(1);
  }
}

bootstrap();
