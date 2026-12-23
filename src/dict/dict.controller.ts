import { Controller, Get, Param } from '@nestjs/common';
import { Matches } from 'class-validator';
import { DictService } from './dict.service.js';

class DictParams {
  @Matches(/^[a-z][a-z0-9_]{0,63}$/)
  code: string;
}

@Controller('dicts')
export class DictController {
  constructor(private readonly dictService: DictService) {}

  @Get(':code')
  getOptions(@Param() { code }: DictParams) {
    return this.dictService.getOptions(code);
  }
}
