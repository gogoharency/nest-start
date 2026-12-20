import { BadRequestException, Controller, Get, Header } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor.js';

@Controller()
class CacheTestController {
  @Get()
  list() {
    return [];
  }

  @Get('public')
  @Header('Cache-Control', 'public, max-age=60')
  publicList() {
    return [];
  }

  @Get('invalid')
  @Header('Cache-Control', 'public, max-age=60')
  invalid() {
    throw new BadRequestException('参数错误');
  }
}

describe('HTTP Cache-Control', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      controllers: [CacheTestController],
    }).compile();
    app = fixture.createNestApplication();
    app.useGlobalInterceptors(new TransformInterceptor());
    const logger = new PinoLogger({ pinoHttp: { enabled: false } });
    app.useGlobalFilters(new AllExceptionsFilter(logger));
    await app.init();
  });

  afterAll(() => app.close());

  it.each([
    ['/', 200, 'no-store'],
    ['/public', 200, 'public, max-age=60'],
    ['/invalid', 400, 'no-store'],
    ['/missing', 404, 'no-store'],
  ] as const)('GET %s', async (path, status, policy) => {
    await request(app.getHttpServer())
      .get(path)
      .expect(status)
      .expect('Cache-Control', policy);
  });
});
