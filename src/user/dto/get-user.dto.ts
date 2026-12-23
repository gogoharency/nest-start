import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

function parseInteger(value: unknown) {
  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
}

export class UserIdParams {
  @Transform(({ value }) => parseInteger(value))
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id: number;
}

export class GetUserDto extends PaginationDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(255)
  username?: string;

  @IsOptional()
  @Transform(({ value }) => parseInteger(value))
  @IsInt()
  @Min(0)
  @Max(2147483647)
  gender?: number;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? [...new Set(value.split(',').map(parseInteger))] : NaN,
  )
  @IsArray()
  @ArrayMaxSize(100, { message: '最多可选择 100 个角色' })
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  roleIds?: number[];
}

