import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Like, Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Roles } from './roles.entity.js';
import type { GetRolesDto } from './dto/get-roles.dto.js';

import { escapeLike } from '../utils/utils.js';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Roles)
    private readonly rolesRepository: Repository<Roles>,
  ) {}

  getOptions() {
    return this.rolesRepository.find({
      select: { id: true, rolename: true },
      order: { id: 'ASC' },
    });
  }

  async allExist(ids: number[], manager: EntityManager) {
    return await manager.countBy(Roles, { id: In(ids) }) === ids.length;
  }

  async findAll({ page, pageSize, rolename }: GetRolesDto) {
    const options = {
      select: { id: true, rolename: true, photo: true },
      order: { id: 'ASC' as const },
      where: {
        rolename: Like(`%${escapeLike(rolename)}%`),
      },
      take: pageSize,
    };
    const [rows, total] = await this.rolesRepository.findAndCount({
      ...options,
      skip: (page - 1) * pageSize,
    });
    const current = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
    // 删除记录或访问旧链接时，回退到最后一个有效页。
    const items = current === page || total === 0
      ? rows
      : await this.rolesRepository.find({ ...options, skip: (current - 1) * pageSize });
    return { rows: items, total, page: current, pageSize };
  }
}
