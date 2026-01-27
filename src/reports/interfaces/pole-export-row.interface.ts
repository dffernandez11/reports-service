import { BaseExportRow } from './base-export-row.interface';

/**
 * Interfaz para filas de exportación de Postes
 */
export interface PoleExportRow extends BaseExportRow {
  height: number;
  load: number;
}
