import { Controller, Get, Post, Patch, Delete } from '@nestjs/common';
import { UserService } from './user.service.js';
import { User } from './user.entity.js';

@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  async getUsers() {
    return this.userService.findAll();
  }

  @Post()
  async addUser() {
    return this.userService.create({
      username: 'test',
      password: 'test',
      email: 'test',
      phone: 'test',
    } as User);
  }

  @Patch()
  updateUser(): any {
    // todo 传递参数id
    // todo 异常处理
    const user = { username: 'newname' } as User;
    return this.userService.update(1, user);
  }

  @Delete()
  deleteUser(): any {
    // todo 传递参数id
    return this.userService.remove(1);
  }

  @Get('/profile')
  getUserProfile(): any {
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
