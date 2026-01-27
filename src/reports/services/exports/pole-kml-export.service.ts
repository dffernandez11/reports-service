import { Injectable, Logger } from '@nestjs/common';
import { KmlGenerator } from '../generators/kml-generator.service';
import { InfrastructureDataRepository } from 'src/reports/repositories/infrastructure-data.repository';
import { NoDataFoundException } from 'src/common/exceptions/report.exception';
import { ExportReportDto } from 'src/reports/dto/export-report.dto';

@Injectable()
export class PoleKmlExportService {
  private readonly logger = new Logger(PoleKmlExportService.name);

  constructor(
    private readonly dataRepository: InfrastructureDataRepository,
    private readonly kmlGenerator: KmlGenerator,
  ) {}

  /**
   * Exporta coordenadas de Postes a KML con filtros opcionales
   */
  async exportKml(filters: ExportReportDto = {}): Promise<string> {
    const placemarks = await this.dataRepository.findPolesForKml(filters);

    if (!placemarks || placemarks.length === 0) {
      const filterInfo =
        Object.keys(filters).length > 0 ? `con filtros: ${JSON.stringify(filters)}` : '';
      throw new NoDataFoundException(`Postes con coordenadas válidas: ${filterInfo}`);
    }

    this.logger.debug(`Generando KML para ${placemarks.length} postes.`);
    return this.kmlGenerator.generateKml(placemarks, 'Postes Geolocalizados');
  }
}
