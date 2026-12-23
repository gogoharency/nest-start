import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { UserService } from './user.service.js';
import { GetUserDto, UserIdParams } from './dto/get-user.dto.js';
import { SaveUserDto } from './dto/save-user.dto.js';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  getUsers(@Query() query: GetUserDto) {
    return this.userService.findAll(query);
  }

  @Get('logs')
  getUserlogs() {
    return this.userService.findLogs(2);
  }

  @Get(':id')
  getUser(@Param() { id }: UserIdParams) {
    return this.userService.findDetail(id);
  }

  @Post()
  addUser(@Body() dto: SaveUserDto) {
    return this.userService.saveUser(dto);
  }

  @Patch(':id')
  updateUser(@Param() { id }: UserIdParams, @Body() dto: SaveUserDto) {
    return this.userService.saveUser(dto, id);
  }

  @Delete(':id')
  deleteUser(@Param() { id }: UserIdParams) {
    return this.userService.remove(id);
  }
}
