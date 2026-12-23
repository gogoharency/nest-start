import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  DeleteDateColumn,
  OneToMany,
  ManyToMany,
  OneToOne,
  BeforeSoftRemove,
  BeforeRecover
} from 'typeorm';
import type { Logs } from '../logs/logs.entity.js';
import { Roles } from '../roles/roles.entity.js';
import type { Profile } from './profile.entity.js';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column({ type: 'varchar', nullable: true, select: false })
  password: string | null;

  @Column({ type: 'varchar', nullable: true, unique: true })
  email: string | null;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @DeleteDateColumn()
  deletedAt: Date | null;

  @OneToOne('Profile', (profile: Profile) => profile.user, {cascade: ['update', 'insert']})
  profile: Profile;

  @OneToMany('Logs', (logs: Logs) => logs.user)
  logs: Logs[];

  @ManyToMany(() => Roles, (roles) => roles.users)
  roles: Roles[];

  @BeforeSoftRemove()
  beforeSoftRemove() {
    console.log('软删除之前');
  }

  @BeforeRecover()
  beforeRecover() {
    console.log('恢复之前');
  }
}
