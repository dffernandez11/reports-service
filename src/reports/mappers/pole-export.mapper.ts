import { Pole } from '../entities/pole.entity';
import { PoleSupport } from '../entities/pole-support.entity';
import { PoleExportRow } from '../interfaces/pole-export-row.interface';

import { BaseInfrastructureExportMapper, InfrastructureMapper } from './base-export.mapper';

class PoleSpecificMapper implements InfrastructureMapper<Pole, PoleExportRow> {
  extractSpecificFields(pole: Pole): Partial<PoleExportRow> {
    return {
      height: pole.height,
      load: pole.load,
    };
  }
}

const poleMapper = new BaseInfrastructureExportMapper<Pole, PoleSupport, PoleExportRow>(
  new PoleSpecificMapper(),
);

export function mapPolesToExportRow(poles: Pole[]): PoleExportRow[] {
  return poleMapper.mapToExportRows(poles);
}
