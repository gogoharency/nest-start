import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { DictData } from './dict-data.entity.js';

@Injectable()
export class DictService {
  constructor(
    @InjectRepository(DictData)
    private readonly data: Repository<DictData>,
  ) {}

  getOptions(code: string) {
    return this.data.find({
      select: { label: true, value: true },
      where: { dictType: { code } },
      order: { sort: 'ASC', id: 'ASC' },
    });
  }

  hasValue(code: string, value: string, manager: EntityManager) {
    return manager.existsBy(DictData, { dictType: { code }, value });
  }
}
