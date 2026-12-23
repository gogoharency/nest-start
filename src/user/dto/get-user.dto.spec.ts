import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { GetUserDto, UserIdParams } from './get-user.dto.js';

describe('用户查询参数', () => {
  it('保留性别零值并解析多选角色和默认分页', () => {
    const query = plainToInstance(GetUserDto, { username: '  示例  ', gender: '0', roleIds: '3,8,3' });
    expect(validateSync(query)).toEqual([]);
    expect(query).toMatchObject({ username: '示例', page: 1, pageSize: 10, gender: 0, roleIds: [3, 8] });
  });

  it('允许最多 100 个不同角色', () => {
    const roleIds = Array.from({ length: 100 }, (_, i) => i + 1).join(',');
    expect(validateSync(plainToInstance(GetUserDto, { roleIds }))).toEqual([]);
    expect(validateSync(plainToInstance(GetUserDto, { roleIds: roleIds + ',101' }))).toHaveLength(1);
  });

  it.each([
    { roleIds: '1,,3' }, { roleIds: '0' }, { roleIds: 'abc' }, { roleIds: ['1', '2'] },
    { gender: '' }, { gender: '-1' }, { pageSize: '101' }, { page: '0' },
    { username: ['a', 'b'] },
  ])('拒绝非法条件 %j', input => {
    expect(validateSync(plainToInstance(GetUserDto, input))).not.toHaveLength(0);
  });

  it.each(['0', '-1', '1e2', '1.1', '2147483648'])('拒绝非法用户 ID %s', id => {
    expect(validateSync(plainToInstance(UserIdParams, { id }))).not.toHaveLength(0);
  });
});
