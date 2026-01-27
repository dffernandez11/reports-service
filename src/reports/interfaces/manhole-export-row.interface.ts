import { BaseExportRow } from './base-export-row.interface';

/**
 * Interfaz para las filas de exportación de Recámaras
 */
export interface ManholeExportRow extends BaseExportRow {
  length: number;
  width: number;
  diameter: number;
  manholeZone: string;
}
