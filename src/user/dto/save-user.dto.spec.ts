import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SaveUserDto } from './save-user.dto.js';

describe('用户表单校验', () => {
  const input = { username: '  示例  ', roleIds: [1, 2], gender: 0 };
  const errors = (fields: object) => validateSync(plainToInstance(SaveUserDto, {
    ...input, ...fields,
  }), { whitelist: true, forbidNonWhitelisted: true });

  it('去除空白，允许性别零值和省略可选字段', () => {
    expect(errors({})).toEqual([]);
    expect(plainToInstance(SaveUserDto, input)).toMatchObject({
      username: '示例', photo: '', address: '',
    });
  });

  it.each(['', '/img/头像.png', 'http://localhost:3000/avatar', 'https://example.org/a.jpg'])(
    '允许头像路径 %s', photo => expect(errors({ photo })).toEqual([]),
  );

  it.each([
    { username: '  ' }, { username: 'a'.repeat(256) }, { roleIds: [] },
    { roleIds: [1, 1] }, { roleIds: [0] }, { roleIds: ['1'] }, { roleIds: 1 },
    { gender: null }, { gender: '' }, { gender: -1 }, { photo: 'data:image/png,123' },
    { photo: 'javascript:alert(1)' }, { photo: '//example.org' }, { photo: '/\\example.org' },
    { photo: 'https://' }, { address: 'a'.repeat(256) }, { email: 'fake' }, { password: 'test' },
  ])('拒绝非法输入 %j', fields => {
    expect(errors(fields)).not.toHaveLength(0);
  });
});
