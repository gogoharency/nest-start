import { BadRequestException, Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RolesService } from './roles.service.js';
import { roleQuerySchema } from './dto/get-roles.dto.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  async getRoles(@Query() query: unknown, @Res({ passthrough: true }) res: Response) {
    const parsed = roleQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException('Invalid role query');

    const [rows, total] = await this.rolesService.findAll(parsed.data);
    res.setHeader('X-Total-Count', total);
    return rows;
  }
}
