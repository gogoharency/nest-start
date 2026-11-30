import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // z.coerce.number() 会自动把字符串 "3000" 转成数字 3000
  PORT: z.coerce.number().default(3000), 
  
  DB_HOST: z.string().min(1, '数据库主机地址不能为空'),
  DB_PORT: z.coerce.number().default(5432),
  DB_USER: z.string(),
  DB_PASS: z.string().min(6, '数据库密码必须大于6位'),
  // 如果是可选的，一定要把 optional() 放在最后
  DB_NAME: z.string().min(1, '长度不能小于1').max(16, '长度不能大于16').optional(),
  
  JWT_SECRET: z.string().min(16, 'JWT密钥太短不安全'),
});