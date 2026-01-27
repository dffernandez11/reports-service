import { Injectable, Logger } from '@nestjs/common';
import { InfrastructureDataRepository } from './repositories/infrastructure-data.repository';
import { PoleExcelGenerator } from './services/generators/pole-excel-generator.service';
import { ManholeExcelGenerator } from './services/generators/manhole-excel-generator.service';
import { PoleKmlExportService } from './services/exports/pole-kml-export.service';
import { ManholeKmlExportService } from './services/exports/manhole-kml-export.service';
import { mapPolesToExportRow } from './mappers/pole-export.mapper';
import { mapManholesToExportRow } from './mappers/manhole-export.mapper';
import { ExportReportDto } from './dto/export-report.dto';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private readonly dataRepository: InfrastructureDataRepository,
    // Excel
    private readonly poleExcelGenerator: PoleExcelGenerator,
    private readonly manholeExcelGenerator: ManholeExcelGenerator,
    // KML
    private readonly poleKmlService: PoleKmlExportService,
    private readonly manholeKmlService: ManholeKmlExportService,
  ) {}

  /**
   * Genera reportes Excel de Postes con filtros opcionales
   */
  async generatePoleExcelReport(filters: ExportReportDto = {}): Promise<string> {
    this.logger.debug('(Postes) Generando reporte Excel');
    const poles = await this.dataRepository.findAllPoles(filters);
    const exportRows = mapPolesToExportRow(poles);
    return this.poleExcelGenerator.generateFromEntities(exportRows);
  }

  /**
   * Genera reportes Excel de Recámaras con filtros opcionales
   */
  async generateManholeExcelReport(filters: ExportReportDto = {}): Promise<string> {
    this.logger.debug('(Recámaras) Generando reporte Excel');
    const manholes = await this.dataRepository.findAllManholes(filters);
    const exportRows = mapManholesToExportRow(manholes);
    return this.manholeExcelGenerator.generateFromEntities(exportRows);
  }

  /**
   * Genera archivos KML de Postes con filtros opcionales
   */
  async generatePoleKmlReport(filters: ExportReportDto = {}): Promise<string> {
    this.logger.debug('(Postes) Generando archivo KML');
    return this.poleKmlService.exportKml(filters);
  }

  /**
   * Genera archivos KML de Recámaras con filtros opcionales
   */
  async generateManholeKmlReport(filters: ExportReportDto = {}): Promise<string> {
    this.logger.debug('(Recámaras) Generando archivo KML');
    return this.manholeKmlService.exportKml(filters);
  }
}
