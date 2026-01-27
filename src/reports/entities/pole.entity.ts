import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Location } from './location.entity';
import { PoleSupport } from './pole-support.entity';
import { IsNotEmpty, IsNumber, IsPositive, Max, Min } from 'class-validator';

@Entity({ name: 'postes' })
@Index(['serialNumber'])
@Index(['state'])
@Index(['material'])
@Check(`"altura" > 0`)
@Check(`"carga > 0"`)
export class Pole {
  @PrimaryGeneratedColumn('uuid', { name: 'poste_id' })
  id: string;

  @Column({ name: 'numero_serial', unique: true })
  @Index()
  @IsNotEmpty({ message: 'El campo "Número Serial" es obligatorio' })
  serialNumber: string;

  @Column({ name: 'altura', type: 'decimal', precision: 5, scale: 2 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.1)
  @Max(999.99)
  height: number;

  @Column({ name: 'carga', type: 'decimal', precision: 6, scale: 2 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.1)
  @Max(999.99)
  load: number;

  @Column({ name: 'propiedad' })
  @IsNotEmpty()
  ownership: string;

  @Column({ name: 'material', type: 'varchar', length: 50 })
  @Index()
  material: string;

  @Column({ name: 'estado', type: 'varchar', length: 50 })
  @Index()
  state: string;

  @Column({ name: 'ruta_fotos', nullable: true })
  photoPath?: string;

  @ManyToOne(() => Location, (location) => location.poles, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'ubicacion_id' })
  @Index()
  location: Location;

  @OneToMany(() => PoleSupport, (support) => support.pole)
  supports: PoleSupport[];
}
