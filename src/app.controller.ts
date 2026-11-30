import { Controller, Get, Logger } from '@nestjs/common';
import { AppService } from './app.service.js';
import { DataSource } from 'typeorm'

@Controller()
export class AppController {
  private readonly logger = new Logger('loggerlogger');
  constructor(private readonly appService: AppService, private readonly dataSource: DataSource) {}

  @Get()
  getHello(): string {
    this.logger.log('Hello World!logger');
    return this.appService.getHello();
  }

  // 测试pino日志的， typeorm慢查询
  // @Get('test-slow-sql')
// async testSlowSql() {
//   // MySQL：睡 2 秒，必然超过 500ms 阈值
//   return this.dataSource.query('SELECT SLEEP(2)');
// }
}
