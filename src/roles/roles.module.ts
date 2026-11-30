import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Roles } from './roles.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Roles])],
})
export class RolesModule {}
