import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { User } from './user.entity.js';
import * as dotenv from 'dotenv';
import type {getUserDto} from './dto/get-user.dto.js';

@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  async getUsers(@Query() query: getUserDto) {
    return this.userService.findAll(query);
  }

  @Post()
  async addUser(@Body() dto: any, @Req() req: AnyRecord) {
    return this.userService.create({
      username: 'test',
      password: 'test',
      email: 'test',
      phone: 'test',
    } as User);
  }

  @Patch('/:id/:toimc')
  updateUser(
    @Body() dto: AnyRecord,
    @Param('id') id: string,
    @Param('toimc') toimc: string,
  ): any {
    // todo 传递参数id
    // todo 异常处理
    const user = { username: 'newname' } as User;
    return this.userService.update(1, user);
  }

  @Delete()
  deleteUser(@Param('id') id: string): any {
    // todo 传递参数id
    return this.userService.remove(1);
  }

  @Get('/profile')
  getUserProfile(@Query() id: string): any {
    return this.userService.findProfile(2); 
  }

  @Get('/logs')
  getUserlogs(): any {
    return this.userService.findLogs(2);
  }

  // @Get()
  // async getUsers() {
  //     console.log(123123)
  //     return this.userService.getUsers();
  // }

  // @Post()
  // async addUser() {
  //     return this.userService.addUser();
  // }
}
