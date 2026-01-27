import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { Operator } from './operator.entity';
import { Manhole } from './manhole.entity';

@Entity({ name: 'apoyos_recamara' })
export class ManholeSupport {
  @PrimaryColumn({ name: 'operador_id' })
  operatorId: string;

  @PrimaryColumn({ name: 'recamara_id' })
  manholeId: string;

  @Column({ name: 'apoyos', type: 'int', default: 1 })
  supportCount: number;

  @PrimaryColumn({ name: 'fecha_instalacion', type: 'date' })
  installationDate: Date;

  @ManyToOne(() => Operator, (operator) => operator.manholeSupports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'operador_id' })
  operator: Operator;

  @ManyToOne(() => Manhole, (manhole) => manhole.supports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recamara_id' })
  manhole: Manhole;
}
