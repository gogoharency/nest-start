import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';               
import { PinoLogger } from 'nestjs-pino';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { AppLoggerModule } from './logger/logger.module.js';
import { HttpModule } from './common/http/http.module.js'
import { TypeOrmPinoLogger } from './logger/typeorm-pino.logger.js';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UserModule } from './user/user.module.js';
import { DictModule } from './dict/dict.module.js';
import { RolesModule } from './roles/roles.module.js';
import { LogsModule } from './logs/logs.module.js'
// 1. 引入 ConfigModule
import { ConfigModule } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';

// 1. 新增引入 TypeOrmModule
import { TypeOrmModule } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from './common/snake-naming.strategy.js';

// 2. 引入你写好的配置文件和校验规则 (注意路径)
import dbConfig from './config/db.config.js';
import jwtConfig from './config/jwt.config.js';
import { validateEnv } from './env.validation.js';

@Module({
  imports: [
    //配置 ConfigModule
    ConfigModule.forRoot({
      isGlobal: true, // 设为全局，这样 UserModule 等其他模块就不用再 import 了
      envFilePath: `.env.${process.env.NODE_ENV || 'development'}`, // 自动读取根目录下的 .env.development
      load: [dbConfig, jwtConfig], // 加载你拆分好的配置
      validate: validateEnv,
    }),
    // 2. 新增 TypeORM 异步配置
    TypeOrmModule.forRootAsync({
      // 把 dbConfig 注入进来
      inject: [dbConfig.KEY, PinoLogger],
      useFactory: (db: ReturnType<typeof dbConfig>, pino: PinoLogger) => ({
        type: 'mysql',
        host: db.host,
        port: db.port,
        username: db.user,
        password: db.pass,
        database: db.database,
        // 自动加载通过 forFeature 注册的实体，不用手动写 entities 数组
        autoLoadEntities: true,
        // 生产环境务必为 false，防止自动修改表结构。true：同步本地schema和数据库->初始化的时候使用
        synchronize: false,
        // ① 自定义 logger
        logger: new TypeOrmPinoLogger(pino),

        // ② 慢查询阈值（毫秒）
        maxQueryExecutionTime: 1000,
        // name自动生成
        namingStrategy: new SnakeNamingStrategy(),
        // 建议开启日志，方便你学习 SQL 和排查问题
        logging: ['error', 'warn', 'schema'],
      }),
    }),
    // TypeOrmModule.forRootAsync({
    //   // 把 dbConfig 注入进来
    //   inject: [ConfigService],
    //   useFactory: (configService: ConfigService) => ({
    //     type: 'mysql',
    //     host: configService.getOrThrow<string>('db.host'),
    //     port: configService.getOrThrow<number>('db.port'),
    //     username: configService.getOrThrow<string>('db.user'),
    //     password: configService.getOrThrow<string>('db.pass'),
    //     database: configService.getOrThrow<string>('db.database'),
    //     // 自动加载通过 forFeature 注册的实体，不用手动写 entities 数组
    //     autoLoadEntities: true,
    //     // 生产环境务必为 false，防止自动修改表结构。true：同步本地schema和数据库->初始化的时候使用
    //     synchronize: false,
    //     // 建议开启日志，方便你学习 SQL 和排查问题
    //     logging: ['error'],
    //   }),
    // }),
    UserModule,
    DictModule,
    RolesModule,
    LogsModule,
    AppLoggerModule,
    HttpModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        transformOptions: { enableImplicitConversion: false },
      }),
    },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
  ],
})
export class AppModule {}
