import { Controller, Get, Query } from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { GetRolesDto } from './dto/get-roles.dto.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get('options')
  getOptions() {
    return this.rolesService.getOptions();
  }

  @Get()
  getRoles(@Query() query: GetRolesDto) {
    return this.rolesService.findAll(query);
  }
}
