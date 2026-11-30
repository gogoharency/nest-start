import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  // pino
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  console.log('00000');
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
