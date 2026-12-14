import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  BeforeUpdate
} from 'typeorm';
import { User } from './user.entity.js';

@Entity('profile')
export class Profile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  gender: number;

  @Column()
  photo: string;

  @Column()
  address: string;

  @OneToOne(() => User, {
    onDelete: 'CASCADE', //当 User 被删除时，这个 Profile 也会被级联删除
  })
  @JoinColumn({ name: 'user_id' }) //关联的外键
  user: User | null;

  @BeforeUpdate()
  updateDates() {
    console.log('BeforeUpdate');
  }
}
