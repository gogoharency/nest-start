// typeorm慢查询
import type { Logger as TypeOrmLogger } from 'typeorm';
import { PinoLogger } from 'nestjs-pino';

export class TypeOrmPinoLogger implements TypeOrmLogger {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext('TypeORM');
  }

  logQuery(query: string, parameters?: unknown[]) {
    this.logger.debug({ query, parameters }, 'SQL');
  }

  logQueryError(error: string | Error, query: string) {
    const code = (error as { code?: string })?.code;
    // 堆栈由 AllExceptionsFilter 统一记录，这里只留错误码和 SQL 摘要
    this.logger.warn({ code, query: query.slice(0, 300) }, 'SQL failed');
  }

  logQuerySlow(time: number, query: string) {
    this.logger.warn({ duration: Math.round(time), query: query.slice(0, 500) }, 'slow query');
  }

  logSchemaBuild(message: string) {
    this.logger.debug(message);
  }

  logMigration(message: string) {
    this.logger.info(message);
  }

  log(level: 'log' | 'info' | 'warn', message: unknown) {
    this.logger[level === 'log' ? 'info' : level]({ message }, 'TypeORM');
  }
}