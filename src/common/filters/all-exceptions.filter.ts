// 把异常记进日志（带 reqId 和堆栈），把安全的信息返回给前端（5xx 不暴露细节）。把 4xx 的日志级别从 error 降成 warn
import {
  ArgumentsHost, Catch, HttpException, HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

@Catch()
export class AllExceptionsFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    if (res.headersSent) return;

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const reqId = (req as any).id;

    // 5xx 记 error，4xx 记 warn
   const level = status >= 500 ? 'error' : status === 404 ? 'debug' : 'warn';
    this.logger[level](
      {
        err: exception,
        reqId,
        method: req.method,
        url: req.url,
        status,
        userId: (req as any).user?.id,
      },
      'request failed',
    );

    // 安全地取 message
    let message: string;
    if (status >= 500) {
      message = '服务器内部错误';
    } else if (exception instanceof HttpException) {
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : (body as any)?.message ?? exception.message;
    } else {
      message = '请求失败';
    }

    res.status(status).json({
      statusCode: status,
      message,
      requestId: reqId,
    });
  }
}