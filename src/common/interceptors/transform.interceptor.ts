import { HttpStatus, Injectable, StreamableFile } from '@nestjs/common';
import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';
import { SKIP_RESPONSE_WRAP } from '../decorators/unwrapped-sse.decorator.js';

/** 统一响应结构 */
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  requestId?: string;
}

/** 普通 HTTP 成功响应沿用当前状态码，由拦截器统一包装数据。 */
@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T | null> | T>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T | null> | T> {
    if ( // SEE处理
      context.getType() !== 'http' ||
      Reflect.getMetadata(SKIP_RESPONSE_WRAP, context.getHandler()) === true
    ) {
      return next.handle();
    }

    const ctx = context.switchToHttp();
    const { id: requestId } = ctx.getRequest<Request & { id?: string }>();
    const res = ctx.getResponse<Response>();

    return next.handle().pipe(
      map((data): ApiResponse<T | null> | T => {
        const statusCode = res.statusCode;
        const isSuccess = statusCode >= HttpStatus.OK && statusCode < 300;
        if (
          res.headersSent ||
          !isSuccess ||
          statusCode === HttpStatus.NO_CONTENT ||
          statusCode === HttpStatus.RESET_CONTENT ||
          data instanceof StreamableFile
        ) {
          return data;
        }

        return {
          code: statusCode,
          message: statusCode === HttpStatus.CREATED ? '创建成功' : '操作成功',
          data: data ?? null,
          ...(requestId ? { requestId } : {}),
        };
      }),
    );
  }
}
