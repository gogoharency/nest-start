import { Global, Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { buildLoggerParams } from './logger.config.js';

@Global() //让 TypeORM 自定义日志器能注入 PinoLogger
@Module({
  imports: [LoggerModule.forRoot(buildLoggerParams())],
  exports: [LoggerModule],
})
export class AppLoggerModule {}