import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

const config = {
  DB_HOST: 'localhost',
  DB_USER: 'tester',
  DB_PASS: 'example',
  JWT_SECRET: 'example-test-key',
};

describe('validateEnv', () => {
  it('defaults ports and environment and ignores unrelated keys', () => {
    const env = validateEnv({ ...config, OTHER: 'ignored' });
    expect(env).toMatchObject({ NODE_ENV: 'development', PORT: 3001, DB_PORT: 3306 });
    expect(env).not.toHaveProperty('OTHER');
  });

  it('converts both ports to numbers', () => {
    expect(validateEnv({ ...config, PORT: '4000', DB_PORT: '3307' }))
      .toMatchObject({ PORT: 4000, DB_PORT: 3307 });
  });

  it.each([
    ['PORT', '0'], ['DB_PORT', '65536'], ['PORT', 'abc'], ['NODE_ENV', 'invalid'],
    ['DB_NAME', ''], ['DB_HOST', ''], ['DB_USER', ''], ['JWT_SECRET', 'short'],
    ['DB_PASS', 'short'],
  ])('rejects invalid %s without printing its value', (key, value) => {
    expect(() => validateEnv({ ...config, [key]: value }))
      .toThrow(new Error('环境变量校验失败：' + key));
  });
});
