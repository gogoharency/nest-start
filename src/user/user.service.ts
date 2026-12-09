import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { User } from './user.entity.js';
import type { getUserDto } from './dto/get-user.dto.js';
import { escapeLike } from '../utils/utils.js';
import { onWhere, conditionUtils } from '../utils/db.helper.js';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  findAll(query: getUserDto) {
    const { page, pageSize = 10, username, gender, role } = query;
    console.log(query);
    // const obj = {
    //   // username,
    //   profile: {
    //     gender: gender,
    //   },
    //   roles: {
    //     rolename: role,
    //   },
    // };
    // const where = {
    //   username: Like(`%${escapeLike(username)}%`),
    //   ...onWhere(obj),
    // };
    // return this.userRepository.find({
    //   select: {
    //     id: true,
    //     username: true,
    //     email: true,
    //     profile: {
    //       gender: true,
    //     },
    //     roles: {
    //       rolename: true,
    //     },
    //   },
    //   relations: { profile: true, roles: true },
    //   where: {
    //     // username: Like(`%${escapeLike(username)}%`),
    //     // username,
    //     // profile: {
    //     //   gender: Number(gender),
    //     // },
    //     // roles: {
    //     //   rolename: role,
    //     // },
    //     ...where
    //   },
    //   take: pageSize,
    //   skip: (page - 1) * pageSize,
    // });
    // createQueryBuilder
    // return this.userRepository
    //   .createQueryBuilder('user')
    //   .leftJoinAndSelect('user.profile', 'profile')
    //   .leftJoinAndSelect('user.roles', 'roles')
    //   .where('username Like :username', {
    //     username: `%${escapeLike(username)}%`,
    //   })
    //   .andWhere('profile.gender = :gender', { gender })
    //   .andWhere('roles.rolename = :role', { role })
    //   .take(pageSize)
    //   .skip((page - 1) * pageSize)
    //   .getMany()

    const obj = {
      // 'user.username': username,
      'profile.gender': gender,
      'roles.rolename': role,
    };
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.profile', 'profile')
      .leftJoinAndSelect('user.roles', 'roles');
    if (username) {
      queryBuilder.where('username Like :username', {
        username: `%${escapeLike(username)}%`,
      });
    }
    const newQuery = conditionUtils(queryBuilder, obj);

     return (
      newQuery
        // .take(pageSize)
        // .skip((page - 1) * pageSize)
        .getMany()
    );
  }
  find(username: string) {
    return this.userRepository.findOne({ where: { username } });
  }
  async create(user: User) {
    const userTmp = await this.userRepository.create(user);
    return this.userRepository.save(userTmp);
  }
  async update(id: number, user: Partial<User>) {
    return this.userRepository.update(id, user);
  }
  remove(id: number) {
    return this.userRepository.delete(id);
  }

  findProfile(id: number) {
    return this.userRepository.findOne({
      where: {
        id,
      },
      relations: {
        profile: true,
      },
    });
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

  // getUsers() {
  //     return {
  //         code: 200,
  //         data: [],
  //         msg: '请求用户列表成功！3',
  //     }
  // }

  // addUser() {
  //     return {
  //         code: 200,
  //         data: {},
  //         msg: '添加用户成功！',
  //     }

  // }
}
