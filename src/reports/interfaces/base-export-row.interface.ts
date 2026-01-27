/**
 * Interfaz base para filas de exportación
 * Contiene campos comunes entre Postes y Recámaras
 */
export interface BaseExportRow {
  serialNumber: string;
  ownership: string;
  material: string;
  state: string;
  address: string;
  description: string;
  zone: string;
  easting: number;
  northing: number;
  utmZone: string;
  operatorName: string;
  serviceType: string;
  supportsCount: number;
  installationDate: string;
}
