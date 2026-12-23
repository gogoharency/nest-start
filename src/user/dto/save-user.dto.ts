import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty, ArrayUnique, IsArray, IsInt, IsNotEmpty, IsString,
  Max, MaxLength, Min, Validate, ValidatorConstraint,
} from 'class-validator';
import type { ValidatorConstraintInterface } from 'class-validator';

function trimText({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

@ValidatorConstraint({ name: 'avatarPath' })
class AvatarPath implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (value === '') return true;
    if (typeof value !== 'string' || /[\\\s]/.test(value)) return false;
    if (value.startsWith('/')) return !value.startsWith('//');
    return /^https?:\/\/[^/]/i.test(value) && URL.canParse(value);
  }
}

export class SaveUserDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: '请输入用户名' })
  @MaxLength(255)
  username: string;

  @IsArray()
  @ArrayNotEmpty({ message: '请至少选择一个角色' })
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  roleIds: number[];

  @IsInt({ message: '请选择性别' })
  @Min(0)
  @Max(2147483647)
  gender: number;

  @Transform(trimText)
  @IsString()
  @MaxLength(255)
  @Validate(AvatarPath, { message: '请输入 HTTP、HTTPS 地址或以 / 开头的站内头像路径' })
  photo = '';

  @Transform(trimText)
  @IsString()
  @MaxLength(255)
  address = '';
}
