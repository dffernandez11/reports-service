import { Manhole } from '../entities/manhole.entity';
import { ManholeSupport } from '../entities/manhole-support.entity';
import { ManholeExportRow } from '../interfaces/manhole-export-row.interface';

import { BaseInfrastructureExportMapper, InfrastructureMapper } from './base-export.mapper';

class ManholeSpecificMapper implements InfrastructureMapper<Manhole, ManholeExportRow> {
  extractSpecificFields(manhole: Manhole): Partial<ManholeExportRow> {
    return {
      length: manhole.length ?? 0,
      width: manhole.width ?? 0,
      diameter: manhole.diameter ?? 0,
      manholeZone: manhole.manholeZone,
    };
  }
}

const manholeMapper = new BaseInfrastructureExportMapper<Manhole, ManholeSupport, ManholeExportRow>(
  new ManholeSpecificMapper(),
);

export function mapManholesToExportRow(manholes: Manhole[]): ManholeExportRow[] {
  return manholeMapper.mapToExportRows(manholes);
}
