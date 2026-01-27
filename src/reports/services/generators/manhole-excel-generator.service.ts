import { Injectable, Logger } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { join } from 'path';

import { ManholeExportRow } from '../../interfaces/manhole-export-row.interface';
import {
  BaseExcelGeneratorService,
  ExcelGeneratorConfig,
  CellMapping,
} from './base-excel-generator.service';

@Injectable()
export class ManholeExcelGenerator extends BaseExcelGeneratorService<ManholeExportRow> {
  protected readonly logger = new Logger(ManholeExcelGenerator.name);

  protected readonly config: ExcelGeneratorConfig = {
    templatePath: join(process.cwd(), 'templates', 'plantilla-informe-recamaras.xlsx'),
    logoPath: join(process.cwd(), 'assets', 'logo-emtel.png'),
    startRow: 17,
    reportName: 'informe-recamaras',
  };

  protected readonly cellMapping: CellMapping = {
    id: 1,
    serialNumber: 2,
    length: 4,
    width: 5,
    diameter: 6,
    ownership: 7,
    manholeZone: 8,
    material: 9,
    address: 10,
    description: 12,
    zone: 14,
    easting: 15,
    northing: 16,
    utmZone: 17,
    operatorName: 18,
    serviceType: 19,
    supportsCount: 20,
    installationDate: 21,
    state: 22,
  };

  protected getLogoPosition(): ExcelJS.ImageRange {
    const pos = {
      tl: { col: 2, row: 1 },
      ext: { width: 230, height: 137 },
    };

    return pos as unknown as ExcelJS.ImageRange;
  }

  protected mapRowData(excelRow: ExcelJS.Row, data: ManholeExportRow, rowNumber: number): void {
    excelRow.getCell(this.cellMapping.id).value = rowNumber;
    excelRow.getCell(this.cellMapping.serialNumber).value = data.serialNumber;
    excelRow.getCell(this.cellMapping.length).value = data.length;
    excelRow.getCell(this.cellMapping.width).value = data.width;
    excelRow.getCell(this.cellMapping.diameter).value = data.diameter;
    excelRow.getCell(this.cellMapping.ownership).value = data.ownership;
    excelRow.getCell(this.cellMapping.manholeZone).value = data.manholeZone;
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
