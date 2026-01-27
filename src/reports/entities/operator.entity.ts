import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { PoleSupport } from './pole-support.entity';
import { ManholeSupport } from './manhole-support.entity';

@Entity({ name: 'operadores' })
export class Operator {
  @PrimaryGeneratedColumn('uuid', { name: 'operador_id' })
  id: string;

  @Column({ name: 'operador' })
  operatorName: string;

  @Column({ name: 'tipo_servicio' })
  serviceType: string;

  @OneToMany(() => PoleSupport, (support) => support.operator)
  poleSupports: PoleSupport[];

  @OneToMany(() => ManholeSupport, (support) => support.operator)
  manholeSupports: ManholeSupport[];
}
