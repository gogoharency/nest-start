import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity.js';
import { Profile } from './profile.entity.js';
import { RolesModule } from '../roles/roles.module.js';
import { DictModule } from '../dict/dict.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Profile]), RolesModule, DictModule],
  providers: [UserService],
  controllers: [UserController],
})
export class UserModule {}
