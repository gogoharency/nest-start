import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { DictType } from './dict-type.entity.js';

@Entity('dict_data')
@Unique(['dictType', 'value'])
export class DictData {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => DictType, { nullable: false })
  @JoinColumn({ name: 'dict_type_id' })
  dictType: DictType;

  @Column({ length: 128 })
  label: string;

  @Column({ length: 64 })
  value: string;

  @Column({ default: 0 })
  sort: number;
}
