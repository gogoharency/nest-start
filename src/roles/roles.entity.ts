import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { User } from '../user/user.entity.js'; // import the User entity

@Entity('roles')
export class Roles {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  rolename: string;

  @Column()
  photo: string;

  @ManyToMany(() => User, (user) => user.roles)
  @JoinTable({
    name: 'user_roles', // 1. 中间表的名字

    // 2. 当前表（Roles）在中间表里的外键信息
    joinColumn: {
      name: 'role_id', // 中间表里的列名叫做 role_id
      referencedColumnName: 'id', // 关联到当前 Roles 表的 id 字段
    },

    // 3. 对方表（User）在中间表里的外键信息
    inverseJoinColumn: {
      name: 'user_id', // 中间表里的列名叫做 user_id
      referencedColumnName: 'id', // 关联到 User 表的 id 字段
    },
  })
  users: User[];
}
