/**
 * 注册 SSE 路由，并跳过全局响应包装。
 *
 * 直接使用 @Sse() 会被 TransformInterceptor 包装，导致 EventSource 解析失败，用 @UnwrappedSse('events') 代替 @Sse('events')
 * 因此 SSE 路由必须用本装饰器。
 */
import { applyDecorators, SetMetadata, Sse } from '@nestjs/common';

export const SKIP_RESPONSE_WRAP = Symbol('skipResponseWrap');

/** 注册 SSE 路由，并保留原始事件格式。 */
export function UnwrappedSse(...args: Parameters<typeof Sse>): MethodDecorator {
  return applyDecorators(Sse(...args), SetMetadata(SKIP_RESPONSE_WRAP, true));
}
