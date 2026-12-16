import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { Roles } from './roles.entity.js';
import type { RoleQuery } from './dto/get-roles.dto.js';

import { escapeLike } from '../utils/utils.js';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Roles)
    private readonly rolesRepository: Repository<Roles>,
  ) {}

  findAll(query: RoleQuery) {
    const { page = 1, pageSize = 10, rolename } = query;
    return this.rolesRepository.findAndCount({
      select: { id: true, rolename: true, photo: true },
      order: { id: "ASC" },
      where: {
        rolename: Like(`%${escapeLike(rolename)}%`),
      },
      take: pageSize,
      skip: (page - 1) * pageSize,
    });
  }
}

