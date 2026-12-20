// 把异常记进日志（带 reqId 和堆栈），把安全的信息返回给前端（5xx 不暴露细节）。把 4xx 的日志级别从 error 降成 warn
import {
  ArgumentsHost, Catch, HttpException, HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { DB_ERROR_MAP } from './db-error.map.js';
import type { ApiResponse } from '../interceptors/transform.interceptor.js';

interface ResolvedError {
  status: number;
  message: string;
  /** MySQL 驱动错误码，只写日志，不返回给客户端 */
  dbCode?: string;
}

@Catch()
export class AllExceptionsFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: string }>();
    const res = ctx.getResponse<Response>();
    if (res.headersSent) return;

    const { status, message, dbCode } = this.resolve(exception);
    const reqId = req.id;

    // 5xx 记 error，404 记 debug，其余 4xx 记 warn
    const level = status >= 500 ? 'error' : status === 404 ? 'debug' : 'warn';
    this.logger[level](
      {
        err: exception,
        reqId,
        method: req.method,
        url: req.url,
        status,
        dbCode,
        userId: (req as any).user?.id,
      },
      'request failed',
    );

    // 即使正常响应允许缓存，也不缓存错误响应。
    res.setHeader('Cache-Control', 'no-store');
    res.status(status).json({
      code: status,
      message,
      data: null,
      ...(reqId ? { requestId: reqId } : {}),
    } satisfies ApiResponse<null>);
  }

  /** 把任意异常翻译成「状态码 + 安全文案」 */
  private resolve(exception: unknown): ResolvedError {
    const dbCode = this.extractDbCode(exception);

    // 1. 数据库驱动错误：查表。文案由我们自己写，5xx 也可以安全返回
    if (dbCode && DB_ERROR_MAP[dbCode]) {
      return { ...DB_ERROR_MAP[dbCode], dbCode };
    }

    // 2. 主动抛出的 HttpException
    if (exception instanceof HttpException) {
      const status = exception.getStatus();

      // 5xx 一律模糊化，防止泄露内部信息
      if (status >= 500) {
        return { status, message: '服务器内部错误', dbCode };
      }

      const body = exception.getResponse();
      const raw =
        typeof body === 'string'
          ? body
          : (body as any)?.message ?? exception.message;

      // ValidationPipe 返回的是字符串数组，拼成一句
      const message = Array.isArray(raw) ? raw.join('; ') : String(raw);
      return { status, message, dbCode };
    }

    // 3. 其他未知错误
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: '服务器内部错误',
      dbCode,
    };
  }

  /** TypeORM 的 QueryFailedError 把驱动错误挂在 driverError 上；原始驱动错误则直接在 code */
  private extractDbCode(exception: unknown): string | undefined {
    const err = exception as { driverError?: { code?: string }; code?: string };
    return err?.driverError?.code ?? err?.code;
  }
}
