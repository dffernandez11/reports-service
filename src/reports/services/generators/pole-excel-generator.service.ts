import { Injectable, Logger } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { join } from 'path';

import { PoleExportRow } from '../../interfaces/pole-export-row.interface';
import {
  BaseExcelGeneratorService,
  ExcelGeneratorConfig,
  CellMapping,
} from './base-excel-generator.service';

@Injectable()
export class PoleExcelGenerator extends BaseExcelGeneratorService<PoleExportRow> {
  protected readonly logger = new Logger(PoleExcelGenerator.name);

  protected readonly config: ExcelGeneratorConfig = {
    templatePath: join(process.cwd(), 'templates', 'plantilla-informe-postes.xlsx'),
    logoPath: join(process.cwd(), 'assets', 'logo-emtel.png'),
    startRow: 17,
    reportName: 'informe-postes',
  };

  protected readonly cellMapping: CellMapping = {
    id: 1,
    serialNumber: 2,
    height: 4,
    load: 5,
    ownership: 6,
    material: 7,
    address: 8,
    description: 10,
    zone: 12,
    easting: 13,
    northing: 14,
    utmZone: 15,
    operatorName: 16,
    serviceType: 17,
    supportsCount: 18,
    installationDate: 19,
    state: 20,
  };

  protected getLogoPosition(): ExcelJS.ImageRange {
    const pos = {
      tl: { col: 1, row: 1 },
      ext: { width: 230, height: 137 },
    };

    return pos as unknown as ExcelJS.ImageRange;
  }

  protected mapRowData(excelRow: ExcelJS.Row, data: PoleExportRow, rowNumber: number): void {
    excelRow.getCell(this.cellMapping.id).value = rowNumber;
    excelRow.getCell(this.cellMapping.serialNumber).value = data.serialNumber;
    excelRow.getCell(this.cellMapping.height).value = data.height;
    excelRow.getCell(this.cellMapping.load).value = data.load;
    excelRow.getCell(this.cellMapping.ownership).value = data.ownership;
    excelRow.getCell(this.cellMapping.material).value = data.material;
    excelRow.getCell(this.cellMapping.address).value = data.address;
    excelRow.getCell(this.cellMapping.description).value = data.description;
    excelRow.getCell(this.cellMapping.zone).value = data.zone;
    excelRow.getCell(this.cellMapping.easting).value = data.easting;
    excelRow.getCell(this.cellMapping.northing).value = data.northing;
    excelRow.getCell(this.cellMapping.utmZone).value = data.utmZone;
    excelRow.getCell(this.cellMapping.operatorName).value = data.operatorName;
    excelRow.getCell(this.cellMapping.serviceType).value = data.serviceType;
    excelRow.getCell(this.cellMapping.supportsCount).value = data.supportsCount;
    excelRow.getCell(this.cellMapping.installationDate).value = data.installationDate;
    excelRow.getCell(this.cellMapping.state).value = data.state;
  }
}
