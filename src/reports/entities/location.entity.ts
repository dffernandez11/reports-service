import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Unique, Index } from 'typeorm';

import { Pole } from './pole.entity';
import { Manhole } from './manhole.entity';
import { IsNotEmpty, IsNumber } from 'class-validator';

/**
 * Entidad Location
 * Representa una ubicación geográfica con coordenadas UTM y geográficas.
 *
 * IMPORTANTE:
 * - easting (este): Coordenada X en UTM (m E)
 * - northing (norte): Coordenada Y en UTM (m N)
 */
@Entity({ name: 'ubicacion' })
@Unique(['easting', 'northing', 'utmZone']) // Restricción compuesta
@Index(['zone'])
export class Location {
  @PrimaryGeneratedColumn('uuid', { name: 'ubicacion_id' })
  id: string;

  @Column({ name: 'direccion' })
  @IsNotEmpty()
  address: string;

  @Column({ name: 'descripcion', nullable: true })
  @IsNotEmpty()
  description: string;

  @Column({ name: 'zona' })
  @Index()
  @IsNotEmpty()
  zone: string;

  @Column({ name: 'este', type: 'double precision' })
  @IsNumber()
  easting: number;

  @Column({ name: 'norte', type: 'double precision' })
  @IsNumber()
  northing: number;

  @Column({ name: 'zona_utm' })
  @IsNotEmpty()
  utmZone: string;

  // Relaciones inversas
  @OneToMany(() => Pole, (pole) => pole.location)
  poles: Pole[];

  @OneToMany(() => Manhole, (manhole) => manhole.location)
  manholes: Manhole[];
}
