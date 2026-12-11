import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  OneToMany,
  ManyToMany,
  OneToOne,
  AfterLoad,
  BeforeUpdate,
  BeforeInsert,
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

  @Column({ select: false })
  password: string;

  @Column({ unique: true })
  email: string;

  @Column()
  phone: string;

  @OneToOne('Profile', (profile: Profile) => profile.user)
  profile: Profile;

  @OneToMany('Logs', (logs: Logs) => logs.user)
  logs: Logs[];

  @ManyToMany(() => Roles, (roles) => roles.users)
  roles: Roles[];

  @AfterLoad()
  updateCounters() {
    console.log('AfterLoad', this.username);
  }

  @BeforeInsert()
  insertDates() {
    console.log('BeforeInsert', this.username);
  }

  @BeforeUpdate()
  updateDates() {
    console.log('BeforeUpdate', this.username);
  }
}
