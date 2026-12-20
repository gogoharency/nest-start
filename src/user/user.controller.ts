import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Headers,
} from '@nestjs/common';
import { HttpCode, HttpStatus } from '@nestjs/common';
import { UserService } from './user.service.js';
import type { User } from './user.entity.js';
import * as dotenv from 'dotenv';
import type { getUserDto } from './dto/get-user.dto.js';

@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  async getUsers(@Query() query: getUserDto) {
    return this.userService.findAll(query);
  }

  @Post()
  async addUser(@Body() dto: User, @Req() req: AnyRecord) {
    console.log(dto);
    return this.userService.create(dto);
  }

  // cascade新增 修改
  @Post('/addUserAndProfile/:id')
  @HttpCode(HttpStatus.OK) // 统一返回response code 200
  async addUserAndProfile(
    @Body() dto: any,
    @Param('id') id: string,
    @Req() req: AnyRecord,
    @Headers() headers: any,
  ) {
    console.log(dto);
    return this.userService.createaddUserAndProfile(Number(id), dto);
  }

  // 正确的编辑用patch
  // @Patch('/addUserAndProfile/:id')
  // async addUserAndProfile(
  //   @Body() dto: any,
  //   @Param('id') id: string,
  //   @Req() req: AnyRecord,
  //   @Headers() headers: any,
  // ) {
  //   console.log(dto);
  //   console.log(req);
  //   console.log(headers);
  //   return this.userService.createaddUserAndProfile(Number(id), dto);
  // }

  @Patch('/:id/:toimc')
  updateUser(
    @Body() dto: User,
    @Param('id') id: string,
    @Param('toimc') toimc: string,
  ): any {
    // todo 传递参数id
    // todo 异常处理
    return this.userService.update(Number(id), dto);
  }

  @Delete('/:id')
  deleteUser(@Param('id') id: string): any {
    // todo 传递参数id
    return this.userService.remove(Number(id));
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
