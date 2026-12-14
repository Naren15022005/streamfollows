import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, configureApp } from './app.js';
import { AppConfig, CONFIG } from './config.js';

async function bootstrap() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Detrás de un proxy, para limitar por la IP real del cliente
  app.set('trust proxy', 1);
  configureApp(app);
  await app.listen(app.get<AppConfig>(CONFIG).port);
}

void bootstrap();
