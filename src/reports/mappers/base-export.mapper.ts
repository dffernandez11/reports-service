import { Pole } from '../entities/pole.entity';
import { Manhole } from '../entities/manhole.entity';
import { PoleSupport } from '../entities/pole-support.entity';
import { ManholeSupport } from '../entities/manhole-support.entity';
import { BaseExportRow } from '../interfaces/base-export-row.interface';
import { Logger } from '@nestjs/common';

type InfrastructureEntity = Pole | Manhole;
type SupportEntity = PoleSupport | ManholeSupport;

export interface InfrastructureMapper<
  TEntity extends InfrastructureEntity,
  TRow extends BaseExportRow,
> {
  extractSpecificFields(entity: TEntity): Partial<TRow>;
}

/**
 * Mapper base genérico para exportación de infraestructura
 * Elimina duplicación entre Pole y Manhole mappers
 */
export class BaseInfrastructureExportMapper<
  TEntity extends InfrastructureEntity,
  TSupport extends SupportEntity,
  TRow extends BaseExportRow,
> {
  private readonly logger = new Logger(BaseInfrastructureExportMapper.name);

  constructor(private readonly specificMapper: InfrastructureMapper<TEntity, TRow>) {}

  mapToExportRows(entities: TEntity[]): TRow[] {
    const rows: TRow[] = [];

    for (const entity of entities) {
      const supports = entity.supports as TSupport[];
      const location = entity.location;

      if (!location) {
        this.logger.warn(`Entidad ${entity.serialNumber} sin ubicación, se omitirá`);
        continue;
      }

      if (!supports || supports.length === 0) {
        rows.push(this.createRow(entity, location, null));
      } else {
        for (const support of supports) {
          rows.push(this.createRow(entity, location, support));
        }
      }
    }

    return rows;
  }

  private createRow(
    entity: TEntity,
    location: TEntity['location'],
    support: TSupport | null,
  ): TRow {
    const baseRow: BaseExportRow = {
      serialNumber: entity.serialNumber,
      ownership: entity.ownership,
      material: entity.material,
      state: entity.state,
      address: location.address,
      description: location.description,
      zone: location.zone,
      easting: location.easting,
      northing: location.northing,
      utmZone: location.utmZone,
      operatorName: support?.operator?.operatorName ?? '',
      serviceType: support?.operator?.serviceType ?? '',
      supportsCount: support?.supportCount ?? 0,
      installationDate: support ? this.formatDate(support.installationDate) : '',
    };

    const specificFields = this.specificMapper.extractSpecificFields(entity);

    return { ...baseRow, ...specificFields } as TRow;
  }

  private formatDate(date: Date | string): string {
    if (typeof date === 'string') return date;
    if (date instanceof Date) return date.toISOString().split('T')[0];
    return '';
  }
}
