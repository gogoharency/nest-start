import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('dict_type')
export class DictType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  code: string;

  @Column({ length: 64 })
  name: string;
}
