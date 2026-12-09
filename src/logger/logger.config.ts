import { randomUUID } from 'node:crypto';
import pino from 'pino';
import type { Params } from 'nestjs-pino';

export function buildLoggerParams(): Params {
  const isProd = process.env.NODE_ENV === 'production';

  return {
    pinoHttp: {
      level: isProd ? 'info' : 'debug',

      // 本地彩色可读；生产纯 JSON（SLS 才能解析字段）
      transport: isProd
        ? undefined
        : {
            target: 'pino-pretty',
            options: {
              singleLine: true,
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },

      // 统一时间格式（默认是毫秒时间戳）
      timestamp: pino.stdTimeFunctions.isoTime,

      // 请求 ID：优先用网关透传的
      genReqId: (req, res) => {
        const header = req.headers['x-request-id'];
        const id =
          typeof header === 'string' && header.trim() ? header : randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },

      // 脱敏（默认序列化器可能包含 headers，必须配）
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers["x-api-key"]',
          'req.body.password',
          'req.body.token',
          'res.headers["set-cookie"]',
          'req.query.password',
          'req.query.pwd',
        ],
        censor: '[REDACTED]',
      },

      // 噪音过滤 满足条件的请求不打访问日志
      autoLogging: {
        ignore: (req) =>
          ['/health', '/healthz', '/metrics', '/favicon.ico'].includes(
            req.url ?? '',
          ),
      },

      // 统一附加字段（SLS 可按这些筛选）
      customProps: () => ({
        service: process.env.SERVICE_NAME ?? 'api',
        env: process.env.NODE_ENV ?? 'development',
        version: process.env.APP_VERSION ?? 'dev',
      }),

      // 在生产环境精简，在开发环境开启错误序列化，保证 err 里有 stack
      serializers: isProd
        ? {
            // 请求：只保留必要字段
            req(req) {
              return {
                id: req.id,
                method: req.method,
                url: req.url,
                remoteAddress: req.remoteAddress,
              };
            },

            // 响应：只要状态码
            res(res) {
              return { statusCode: res.statusCode };
            },

            // 错误：白名单，避免 Nest 异常对象里的冗余字段
            err(err) {
              return {
                type: err.name ?? err.constructor?.name,
                message: err.message,
                stack: err.stack,
              };
            },
          }
        : {
            err: pino.stdSerializers.err,
          },
    },
  };
}
