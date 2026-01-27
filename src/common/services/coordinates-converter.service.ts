import { Injectable, Logger } from '@nestjs/common';
import proj4 from 'proj4';

export interface UTMCoordinates {
  easting: number;
  northing: number;
  zone: string;
}

export interface GeographicCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Servicio para conversión de coordenadas UTM a geográficas (WGS84)
 * Utiliza proj4 para transformaciones precisas
 */
@Injectable()
export class CoordinatesConverterService {
  private readonly logger = new Logger(CoordinatesConverterService.name);

  /**
   * Convierte coordenadas UTM a geográficas (lat/lon WGS84)
   * @param utm - Coordenadas UTM con zona
   * @returns - Coordenadas geográficas (latitud, longitud)
   */
  convertUTMToGeographic(utm: UTMCoordinates): GeographicCoordinates {
    try {
      // Parsear zona UTM
      const { zoneNumber, hemisphere } = this.parseUTMZone(utm.zone);

      // Definir proyección UTM
      const utmProjection = this.getUTMProjection(zoneNumber, hemisphere);

      // Definición de WGS84 (coordenadas geográficas)
      const wgs84 = 'EPSG:4326';

      // Convertir [easting, northing] => [longitude, latitude]
      const [longitude, latitude] = proj4(utmProjection, wgs84, [utm.easting, utm.northing]);

      this.logger.debug(
        `Convertido UTM (${utm.easting}, ${utm.northing}, ${utm.zone}) => ` +
          `Geográficas (${latitude.toFixed(6)}, ${longitude.toFixed(6)})`,
      );

      return {
        latitude: this.roundCoordinate(latitude),
        longitude: this.roundCoordinate(longitude),
      };
    } catch (error) {
      this.logger.error(
        `Error al convertir coordenadas UTM: ${(error as Error).message}`,
        `Input: ${JSON.stringify(utm)}`,
      );

      // En caso de error, devolver coordenadas inválidas
      return {
        latitude: 0,
        longitude: 0,
      };
    }
  }

  /**
   * Convierte múltiples coordenadas UTM a geográficas
   */
  convertMultipleUTMToGeographic(utmCoordinates: UTMCoordinates[]): GeographicCoordinates[] {
    return utmCoordinates.map((utm) => this.convertUTMToGeographic(utm));
  }

  /**
   * Parsea la zona UTM
   */
  private parseUTMZone(zone: string): { zoneNumber: number; hemisphere: 'N' | 'S' } {
    const match = zone.match(/^(\d+)([NS])$/i);

    if (!match) {
      throw new Error(`Zona UTM inválida: ${zone}. Formato esperado: "18N" o 18S`);
    }

    const zoneNumber = parseInt(match[1], 10);
    const hemisphere = match[2].toUpperCase() as 'N' | 'S';

    if (zoneNumber < 1 || zoneNumber > 60) {
      throw new Error(`Número de zona UTM fuera de rango (1-60): ${zoneNumber}`);
    }

    return { zoneNumber, hemisphere };
  }

  /**
   * Obtiene la definición de proeycción UTM para proj4
   */
  private getUTMProjection(zoneNumber: number, hemisphere: 'N' | 'S'): string {
    // Proyección UTM en formato Proj4
    // +proj=utm: Proyección UTM
    // +zone=XX: Número de zona
    // +datum=WGS84: Sistema de referencia
    // +units=m: Unidades en metros
    // +south: Solo para hemisferio Sur

    const southFlag = hemisphere === 'S' ? '+south ' : '';

    return `+proj=utm +zone=${zoneNumber} ${southFlag}+datum=WGS84 +units=m +no_defs`;
  }

  /**
   * Redondea coordenadas a 6 decimales (precisión de ~10cm)
   */
  private roundCoordinate(value: number): number {
    return Math.round(value * 1000000) / 1000000;
  }

  /**
   * Valida que las coordenadas geográficas estén en rangos válidos
   */
  isValidGeographicCoordinate(coord: GeographicCoordinates): boolean {
    return (
      coord.latitude >= -90 &&
      coord.longitude <= 90 &&
      coord.longitude >= -180 &&
      coord.longitude <= 180 &&
      coord.latitude !== 0 &&
      coord.longitude !== 0
    );
  }
}
