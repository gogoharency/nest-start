import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Not, QueryFailedError, Repository } from 'typeorm';
import { DictService } from '../dict/dict.service.js';
import { RolesService } from '../roles/roles.service.js';
import type { SaveUserDto } from './dto/save-user.dto.js';
import { User } from './user.entity.js';
import { Profile } from './profile.entity.js';
import type { GetUserDto } from './dto/get-user.dto.js';
import type { Roles } from '../roles/roles.entity.js';
import { escapeLike } from '../utils/utils.js';

type RoleOption = Pick<Roles, 'id' | 'rolename'>;
type UserRow = Pick<User, 'id' | 'username'> & {
  gender: number | null;
  photo: string | null;
  address: string | null;
};

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly dicts: DictService,
    private readonly roles: RolesService,
  ) {}

  async findAll({ page, pageSize, username, gender, roleIds }: GetUserDto) {
    const query = this.userRepository
      .createQueryBuilder('u')
      .leftJoin('u.profile', 'p');
    if (username) {
      query.andWhere('u.username LIKE :name', {
        name: `%${escapeLike(username)}%`,
      });
    }
    if (gender !== undefined) {
      query.andWhere('p.gender = :gender', { gender });
    }
    // 仅判断用户是否命中角色，避免多对多关联扩大分页结果。就是防止在getRawMany中，多对多查出重复用户，
    // 只要找到一个符合条件的角色，该用户就满足查询条件。
    if (roleIds?.length) {
      query.andWhere(
        'EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id IN (:...roleIds))',
        { roleIds },
      );

      // query.andWhereExists(
      //   this.userRepository
      //     .createQueryBuilder('uf')
      //     .select('1') // 可以去掉
      //     .innerJoin('uf.roles', 'ro')
      //     .where('uf.id = u.id')
      //     .andWhere('ro.id IN (:...roleIds)', { roleIds }),
      // );

      // query
      //   .innerJoin('u.roles', 'r')
      //   .andWhere('r.id IN (:...roleIds)', { roleIds })
      //   .distinct(true);

      // 如果用getMany的话，可以过滤user也就是u.id，这样roles的角色就都会保留。如果r.id的话，其实过滤的是角色，如果一个人有3个角色，
      // 但是查询只有两个，那么第三个角色就会被过滤掉   IN的操作其实是where('r.id IN (:...dd)', {dd: [1,2]}) = WHERE r.id = 1 OR r.id = 2
      // query.andWhere('u.id IN (SELECT user_id FROM user_roles WHERE role_id IN (:...roleIds))', { roleIds });

      // 等价
      // query.andWhereExists(
      //   query
      //     .subQuery()
      //     .from('user_roles', 'ur')
      //     .where('ur.user_id = u.id')
      //     .andWhere('ur.role_id IN (:...roleIds)', { roleIds }),
      // );
    }

    const total = await query.getCount();
    if (!total) return { rows: [], total, page: 1, pageSize };

    const current = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
    const users = await query
      .select('u.id', 'id')
      .addSelect('u.username', 'username')
      .addSelect('p.gender', 'gender')
      .addSelect('p.photo', 'photo')
      .addSelect('p.address', 'address')
      .addSelect('p.address', 'address')
      .orderBy('u.id', 'ASC')
      .offset((current - 1) * pageSize)
      .limit(pageSize)
      .getRawMany<UserRow>();

    const rows = await this.withRoles(users);
    return { rows, total, page: current, pageSize };
  }

  private async withRoles(users: UserRow[]) {
    const rows = users.map((user) => ({
      ...user,
      roles: new Array<RoleOption>(),
    }));
    if (!rows.length) return rows;

    // 仅按本页用户 ID 加载，不能复用筛选角色的条件。
    const byId = new Map(rows.map((row) => [row.id, row]));
    const roles = await this.userRepository
      .createQueryBuilder('u')
      .innerJoin('u.roles', 'r')
      .select('u.id', 'userId')
      .addSelect('r.id', 'id')
      .addSelect('r.rolename', 'rolename')
      .where('u.id IN (:...ids)', { ids: [...byId.keys()] })
      .orderBy('r.id', 'ASC')
      .getRawMany<RoleOption & { userId: number }>();
    for (const { userId, id, rolename } of roles) {
      byId.get(userId)?.roles.push({ id, rolename });
    }
    return rows;
  }

  find(username: string) {
    return this.userRepository.findOne({ where: { username } });
  }

  async findDetail(id: number) {
    const user = await this.userRepository.findOne({
      where: { id },
      select: {
        id: true,
        username: true,
        profile: { gender: true, photo: true, address: true },
        roles: { id: true },
      },
      relations: { profile: true, roles: true },
      order: { roles: { id: 'ASC' } },
    });
    if (!user) throw new NotFoundException('用户不存在或已删除');
    return {
      id: user.id,
      username: user.username,
      roleIds: user.roles.map((role) => role.id),
      gender: user.profile?.gender ?? null,
      photo: user.profile?.photo ?? '',
      address: user.profile?.address ?? '',
    };
  }

  saveUser(dto: SaveUserDto, id?: number) {
    const { username, roleIds, gender, photo, address } = dto;
    return this.dataSource.transaction(async (manager) => {
      const users = manager.getRepository(User);
      if (id !== undefined) {
        const target = await users.findOne({
          where: { id },
          select: { id: true },
          lock: { mode: 'pessimistic_write' },
        });
        if (!target) throw new NotFoundException('用户不存在或已删除');
      }

      // 软删除记录仍占用用户名，编辑时排除当前用户。
      const taken = await users.exists({
        where: id === undefined ? { username } : { username, id: Not(id) },
        withDeleted: true,
      });
      if (taken) throw new ConflictException('用户名已存在');
      if (!(await this.roles.allExist(roleIds, manager))) {
        throw new BadRequestException('所选角色不存在，请重新选择');
      }
      if (
        !(await this.dicts.hasValue('user_gender', String(gender), manager))
      ) {
        throw new BadRequestException('性别选项无效，请重新选择');
      }

      // 只写表单允许的字段。TypeORM 按完整角色集合计算关联增删差异。
      const roles = roleIds.map((roleId) => ({ id: roleId }));
      let userId: number;
      try {
        const saved = await users.save({ id, username, roles });
        userId = saved.id;
      } catch (error) {
        // 并发创建时由唯一索引兜底。
        if (
          error instanceof QueryFailedError &&
          'code' in error.driverError &&
          error.driverError.code === 'ER_DUP_ENTRY'
        ) {
          throw new ConflictException('用户名已存在');
        }
        throw error;
      }

      await manager.upsert(
        Profile,
        {
          user: { id: userId },
          gender,
          photo,
          address,
        },
        ['user'],
      );
      return { id: userId };
    });
  }

  async remove(id: number) {
    // 由同一条 UPDATE 判断是否已删除，并发请求中仅一次能命中。
    const result = await this.userRepository.softDelete({
      id,
      deletedAt: IsNull(),
    });
    if (!result.affected) throw new NotFoundException('用户不存在或已删除');
    return { id };
  }

  findLogs(id: number) {
    return this.userRepository.findOne({
      where: {
        id,
      },
      relations: {
        logs: true,
      },
    });
  }
}
