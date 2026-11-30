import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const application = await NestFactory.create(AppModule);
  const configService = application.get(ConfigService);
  application.setGlobalPrefix('api');
  application.enableShutdownHooks();
  application.enableCors({
    origin: configService.getOrThrow<string>('CORS_ORIGIN'),
  });
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Readme — API Gateway')
    .setDescription(
      'API для фронтенда: авторизация, публикации, профили, реакции и рассылка.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', application, () =>
    SwaggerModule.createDocument(application, swaggerConfig),
  );
  const port = configService.getOrThrow<number>('PORT');
  await application.listen(port);
  Logger.log(`API Gateway: http://localhost:${port}/api/docs`);
}

bootstrap().catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : 'Не удалось запустить API Gateway',
  );
  process.exitCode = 1;
});
