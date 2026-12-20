import { Controller, Get, Header, Query } from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { GetRolesDto } from './dto/get-roles.dto.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  getRoles(@Query() query: GetRolesDto) {
    return this.rolesService.findAll(query);
  }
}
