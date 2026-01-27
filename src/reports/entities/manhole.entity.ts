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
import { ManholeSupport } from './manhole-support.entity';
import { IsNotEmpty, IsNumber, IsOptional, IsPositive, Max, Min } from 'class-validator';

@Entity({ name: 'recamaras' })
@Index(['serialNumber'])
@Index(['state'])
@Index(['material'])
@Check(`"largo" IS NULL OR "largo" > 0`)
@Check(`"ancho" IS NULL OR "ancho" > 0`)
@Check(`"diametro" IS NULL OR "diametro" > 0`)
export class Manhole {
  @PrimaryGeneratedColumn('uuid', { name: 'recamara_id' })
  id: string;

  @Column({ name: 'numero_serial', unique: true })
  @Index()
  @IsNotEmpty({ message: 'El campo "Número Serial" es obligatorio' })
  serialNumber: string;

  @Column({ name: 'largo', type: 'decimal', precision: 5, scale: 2, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.1)
  @Max(999.99)
  length?: number;

  @Column({ name: 'ancho', type: 'decimal', precision: 5, scale: 2, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.1)
  @Max(999.99)
  width?: number;

  @Column({ name: 'diametro', type: 'decimal', precision: 5, scale: 2, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.1)
  @Max(999.99)
  diameter?: number;

  @Column({ name: 'propiedad' })
  @IsNotEmpty()
  ownership: string;

  @Column({ name: 'zona' })
  @IsNotEmpty()
  manholeZone: string;

  @Column({ name: 'material', type: 'varchar', length: 50 })
  @Index()
  material: string;

  @Column({ name: 'estado', type: 'varchar', length: 50 })
  @Index()
  state: string;

  @Column({ name: 'ruta_fotos', nullable: true })
  photoPath?: string;

  @ManyToOne(() => Location, (location) => location.manholes, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'ubicacion_id' })
  @Index()
  location: Location;

  @OneToMany(() => ManholeSupport, (support) => support.manhole)
  supports: ManholeSupport[];
}
