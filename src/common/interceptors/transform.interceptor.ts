import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

/** 统一响应结构 */
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  requestId?: string;
}

/**
 * 全局响应拦截器：把 controller 的返回值包装成统一结构
 *
 * 成功：{ code, message, data, requestId }
 * code 取 HTTP 状态码（200 正常，201 创建）
 *
 * 注意：
 * - 文件流（StreamableFile）原样返回，不包装
 * - 已经是对齐结构的对象不再二次包装
 * - 业务语义（如 affected = 0 是否算失败）应在 service 层判断，这里不处理
 */
@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T | null> | T>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T | null> | T> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<{ id?: string }>();
    const res = ctx.getResponse<{ statusCode?: number }>();
    const requestId = req?.id;

    return next.handle().pipe(
      map((data) => {
        // 1. 文件下载：包装会破坏响应体
        if (data instanceof StreamableFile) {
          return data;
        }

        // 2. 已经是统一结构（比如内部模块手动构造），不再套一层
        if (
          data !== null &&
          typeof data === 'object' &&
          'code' in data &&
          'message' in data
        ) {
          return data as unknown as ApiResponse<T | null>;
        }

        // 3. 用 HTTP 状态码作为业务 code：@HttpCode(201) 时会自动变成 201
        const status = res?.statusCode ?? 200;

        return {
          code: status,
          message: status === 201 ? '创建成功' : '操作成功',
          data: (data ?? null) as T | null,
          ...(requestId ? { requestId } : {}),
        };
      }),
    );
  }
}
