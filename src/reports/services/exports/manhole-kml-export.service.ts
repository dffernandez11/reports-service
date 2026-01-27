import { Injectable, Logger } from '@nestjs/common';
import { KmlGenerator } from '../generators/kml-generator.service';
import { InfrastructureDataRepository } from 'src/reports/repositories/infrastructure-data.repository';
import { NoDataFoundException } from 'src/common/exceptions/report.exception';
import { ExportReportDto } from 'src/reports/dto/export-report.dto';

@Injectable()
export class ManholeKmlExportService {
  private readonly logger = new Logger(ManholeKmlExportService.name);

  constructor(
    private readonly dataRepository: InfrastructureDataRepository,
    private readonly kmlGenerator: KmlGenerator,
  ) {}

  /** */
  async exportKml(filters: ExportReportDto = {}): Promise<string> {
    const placemarks = await this.dataRepository.findManholesForKml(filters);

    if (!placemarks || placemarks.length === 0) {
      const filterInfo =
        Object.keys(filters).length > 0 ? ` con filtros: ${JSON.stringify(filters)}` : '';
      throw new NoDataFoundException(`Recámaras con coordenadas válidas: ${filterInfo}`);
    }

    this.logger.debug(`Generando KML para ${placemarks.length} récamaras.`);
    return this.kmlGenerator.generateKml(placemarks, 'Recámaras Geolocalizadas');
  }
}
