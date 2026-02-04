// Polyfill for Node.js < 19 where crypto is not globally available
import { webcrypto } from 'crypto';
if (!globalThis.crypto) {
  globalThis.crypto = webcrypto as Crypto;
}

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import * as express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const configService = app.get(ConfigService);

  // Handle raw body for Stripe webhooks (required for signature verification)
  app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));

  app
    .setGlobalPrefix(configService.get<string>('GLOBAL_API_PREFIX') as string)
    .useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    )
    .use('/public', express.static(join(__dirname, '..', 'public')))
    .enableCors();

  const config = new DocumentBuilder()
    .setTitle('Muslin Spouse')
    .setDescription('API documentation for Muslin Spouse application')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(
    configService.get<string>('SWAGGER_API_PREFIX') ?? '/api/docs',
    app,
    document,
  );
  await app.listen(configService.get<number>('APP_PORT') ?? 3000).then(() => {
    Logger.debug(
      `APP IS RUNNING ON PORT ${configService.get<number>('APP_PORT') ?? 3000}`,
    );
  });
}
bootstrap();
