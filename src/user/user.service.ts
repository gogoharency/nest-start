import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository, Not, IsNull } from 'typeorm';
import type { DeepPartial } from 'typeorm';
import { User } from './user.entity.js';
import { Profile } from './profile.entity.js';
import type { getUserDto } from './dto/get-user.dto.js';
import { escapeLike } from '../utils/utils.js';
import { onWhere, conditionUtils } from '../utils/db.helper.js';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
     @InjectRepository(Profile)
    private readonly profileRepository: Repository<Profile>,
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
    //   .select(['user.id', 'user.username'])
    //   .leftJoinAndSelect('user.profile', 'profile')
    //   .leftJoinAndSelect('user.roles', 'roles')
    //   .where('username Like :username', {
    //     username: `%${escapeLike(username)}%`,
    //   })
    //   .andWhere('profile.gender = :gender', { gender })
    //   .andWhere('roles.rolename = :role', { role })
    //   .take(pageSize)
    //   .skip((page - 1) * pageSize)
    //   .getRawMany()

    const obj = {
      // 'user.username': username,
      'profile.gender': gender,
      'roles.rolename': role,
    };
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.profile', 'profile')
      .leftJoinAndSelect('user.roles', 'roles');
    if (username) { // 因为加了escapeLike，这个判断可加可不加
      queryBuilder.where('username Like :username', {
        username: `%${escapeLike(username)}%`,
      });
    }
    const newQuery = conditionUtils(queryBuilder, obj);

    return newQuery
      .take(pageSize)
      .skip((page - 1) * pageSize)
      .getMany();
  }
  find(username: string) {
    return this.userRepository.findOne({ where: { username } });
  }
  async create(user: Partial<User>) {
    const userTmp = await this.userRepository.create(user);
    return this.userRepository.save(userTmp);
  }
  async update(id: number, user: Partial<User>) {
    // return this.userRepository.update(id, user); // 不触发勾子
    const userTemp = await this.userRepository.findOneBy({ id: id });
    // if (!userTemp) {
    //   throw new NotFoundException('用户不存在');
    // }
    // if (user.username) {
    //   userTemp.username = user.username;
    // }

    // return this.userRepository.update(id, userTemp);
    if (!userTemp) {
      throw new NotFoundException('用户不存在');
    }

    const updatedUser = this.userRepository.merge(userTemp, user);
    // return this.userRepository
    //   .createQueryBuilder()
    //   .update()
    //   .set(updatedUser)
    //   .where('id = :id', { id })
    //   .execute();
    return this.userRepository.save(updatedUser);
  }
  async remove(id: number) {
    // return this.userRepository.delete(id);

    const user = await this.userRepository.findOneByOrFail({ id });

    // 软删除恢复
    // const user = await this.userRepository.findOneOrFail({
    //   withDeleted: true,
    //   where: { id, deletedAt: Not(IsNull()) },
    // });

    // const user = await this.userRepository
    //   .createQueryBuilder('user')
    //   .withDeleted()
    //   .where('id = :id', { id })
    //   .andWhere('user.deleted_at IS NOT NULL')
    //   .getOneOrFail();
    // return this.userRepository.recover(user);

    return this.userRepository.softRemove(user);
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
  async createaddUserAndProfile(rewardId: number, body: DeepPartial<User>) {
    const userTem = await this.findProfile(rewardId)
    if (userTem) {
      // 编辑
      const newUserTem = this.userRepository.merge(userTem, body)
      await this.userRepository.save(newUserTem);

      // const profile = await this.profileRepository.findOneByOrFail({id: 12})
      // profile.user = this.userRepository.create({id: 39})
      //  await this.profileRepository.update({id: 12}, profile)

      // await this.profileRepository.update({id: 12}, {user: {id: 39}})
      return
    } else {
      // 新增
      const user = this.userRepository.create(body);
      const { id } = await this.userRepository.save(user);
      return { id };
    }
  }
}
