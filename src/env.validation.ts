import 'reflect-metadata';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Length,
  Max, Min, MinLength, validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV = 'development';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3001;

  @IsString()
  @IsNotEmpty()
  DB_HOST: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT = 3306;

  @IsString()
  @IsNotEmpty()
  DB_USER: string;

  @IsString()
  @MinLength(6)
  DB_PASS: string;

  @IsOptional()
  @IsString()
  @Length(1, 16)
  DB_NAME?: string;

  @IsString()
  @MinLength(16)
  JWT_SECRET: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const env = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(env, {
    whitelist: true,
    validationError: { target: false, value: false },
  });
  if (errors.length) {
    throw new Error('环境变量校验失败：' + errors.map(({ property }) => property).join(', '));
  }
  return env;
}
