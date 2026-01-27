import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { Pole } from './pole.entity';
import { Operator } from './operator.entity';

@Entity({ name: 'apoyos_poste' })
export class PoleSupport {
  @PrimaryColumn({ name: 'operador_id' })
  operatorId: string;

  @PrimaryColumn({ name: 'poste_id' })
  poleId: string;

  @Column({ name: 'apoyos', type: 'int', default: 1 })
  supportCount: number;

  @PrimaryColumn({ name: 'fecha_instalacion', type: 'date' })
  installationDate: Date;

  @ManyToOne(() => Operator, (operator) => operator.poleSupports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'operador_id' })
  operator: Operator;

  @ManyToOne(() => Pole, (pole) => pole.supports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'poste_id' })
  pole: Pole;
}
