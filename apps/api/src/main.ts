import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { loadLocalEnvironment, readApiEnvironment } from './config/environment';
import { allowedOrigins } from './modules/identity/identity-security';

async function bootstrap() {
  loadLocalEnvironment();
  const { host, port } = readApiEnvironment();
  const isProduction = process.env.NODE_ENV === 'production';
  allowedOrigins();
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');
  app.use(helmet({ strictTransportSecurity: isProduction }));
  app.use(
    '/api/v1/identity',
    (_req: Request, res: Response, next: NextFunction) => {
      res.setHeader('Cache-Control', 'no-store');
      next();
    },
  );
  app.enableShutdownHooks();

  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('TRANSCOM API')
      .setVersion('1')
      .build();
    SwaggerModule.setup(
      'docs',
      app,
      () => SwaggerModule.createDocument(app, config),
      {
        useGlobalPrefix: true,
        jsonDocumentUrl: 'openapi.json',
        ui: false,
        raw: ['json'],
      },
    );
  }

  await app.listen(port, host);
}

void bootstrap();
