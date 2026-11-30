import { Injectable,Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ConfigType } from '@nestjs/config'; // 明确这是类型
import dbConfig from './config/db.config.js';

@Injectable()
export class AppService {

  constructor(
    // 方式一：强类型注入（推荐，有 TS 智能提示）
    @Inject(dbConfig.KEY) 
    private readonly db: ConfigType<typeof dbConfig>,

    // 方式二：普通注入（适合读取全局变量，如 PORT）
    private readonly configService: ConfigService,
  ) {}
  getHello(): string {

    const port = this.configService.get<number>('PORT');
    
    // 2. 读取嵌套命名空间（推荐用 getOrThrow，没配就报错，防止 undefined）
    const jwtSecret = this.configService.getOrThrow<string>('jwt.secret');

    // 3. 使用强类型注入的对象（这里的 db.port 直接就是 number，输入 db. 会有代码补全）
    console.log('数据库用户:', this.db.user);
    console.log('数据库端口:', this.db.port);
    console.log(`服务运行在 ${port} 端口，JWT 密钥长度是 ${jwtSecret.length}`);

    return 'Hello World!';
  }
}
