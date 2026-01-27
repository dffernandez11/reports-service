import { Injectable, Logger } from '@nestjs/common';
import { existsSync, mkdtempSync } from 'fs';
import * as ExcelJS from 'exceljs';
import { tmpdir } from 'os';
import { join } from 'path';

export interface ExcelGeneratorConfig {
  templatePath: string;
  logoPath: string;
  startRow: number;
  reportName: string;
}

export interface CellMapping {
  [key: string]: number; // columnName -> columnIndex
}

@Injectable()
export abstract class BaseExcelGeneratorService<TRow extends Record<string, any>> {
  protected abstract readonly logger: Logger;
  protected abstract readonly config: ExcelGeneratorConfig;
  protected abstract readonly cellMapping: CellMapping;

  async generateFromEntities(data: TRow[]): Promise<string> {
    this.validateData(data);
    this.validateTemplateExist();

    const workbook = await this.loadTemplate();
    const worksheet = this.getWorksheet(workbook);

    this.insertLogo(workbook, worksheet);
    this.insertData(worksheet, data);

    return this.saveWorkbook(workbook);
  }

  private validateData(data: TRow[]): void {
    if (data.length === 0) {
      throw new Error(`No hay datos para exportar el reporte: ${this.config.reportName}`);
    }
    this.logger.debug(`Generando reporte con ${data.length} registros`);
  }

  private validateTemplateExist(): void {
    if (!existsSync(this.config.templatePath)) {
      throw new Error(`Plantilla no encontrada: ${this.config.templatePath}`);
    }
  }

  private async loadTemplate(): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(this.config.templatePath);
    return workbook;
  }

  private getWorksheet(workbook: ExcelJS.Workbook): ExcelJS.Worksheet {
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error('La hoja de trabajo no se puedo cargar desde la plantilla.');
    }
    return worksheet;
  }

  private insertLogo(workbook: ExcelJS.Workbook, worksheet: ExcelJS.Worksheet): void {
    if (existsSync(this.config.logoPath)) {
      const imageId = workbook.addImage({
        filename: this.config.logoPath,
        extension: 'png',
      });

      worksheet.addImage(imageId, this.getLogoPosition());
    } else {
      this.logger.warn(`Logo no encontrado: ${this.config.logoPath}`);
    }
  }

  protected abstract getLogoPosition(): ExcelJS.ImageRange;

  private insertData(worksheet: ExcelJS.Worksheet, data: TRow[]): void {
    data.forEach((row, index) => {
      const excelRow = worksheet.getRow(this.config.startRow + index);
      this.mapRowData(excelRow, row, index + 1);
      excelRow.commit();
    });
  }

  protected abstract mapRowData(excelRow: ExcelJS.Row, data: TRow, rowNumber: number): void;

  private async saveWorkbook(workbook: ExcelJS.Workbook): Promise<string> {
    const tempDir = mkdtempSync(join(tmpdir(), 'excel-report-'));
    const filename = `${this.config.reportName}-${Date.now()}.xlsx`;
    const outputPath = join(tempDir, filename);

    await workbook.xlsx.writeFile(outputPath);
    this.logger.log(`Archivo Excel generado: ${outputPath}`);

    return outputPath;
  }
}
