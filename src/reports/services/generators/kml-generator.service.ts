import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { FileSystemException, NoDataFoundException } from 'src/common/exceptions/report.exception';
import { KmlPoint } from 'src/reports/interfaces/kml-point.interface';

/**
 * Generador de archivos KML compatible con Google Earth
 * Este servicio recibe un arreglo de ubicaciones con nombre y coordenadas
 * y genera un archivo KML con puntos geográficos etiquetados
 */

@Injectable()
export class KmlGenerator {
  private readonly logger = new Logger(KmlGenerator.name);

  /**
   * Genera un archivo '.kml' con los puntos geográficos provistos.
   * Compatible con Google Earth y otras herramientas de visualización geoespacial.
   *
   * @param points Arreglo de puntos con nombre, descripción, y coordenadas.
   * @param folderName Nombre del documento/folder en el archivo KMl
   * @returns Ruta del archivo temporal generado
   */
  generateKml(points: KmlPoint[], folderName: string = 'Puntos Geográficos'): string {
    if (!points || points.length === 0) {
      throw new NoDataFoundException('No hay puntos geográficos para exportar KML.');
    }

    this.logger.debug(`Generando archivo KML con ${points.length} puntos de coordenadas.`);

    const kmlContent = this.buildKmlContent(points, folderName);
    const filePath = this.saveKmlFile(kmlContent);

    this.logger.log(`Archivo KML generado: ${filePath}`);
    return filePath;
  }

  private buildKmlContent(points: KmlPoint[], folderName: string): string {
    let content = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    content += `<kml xmlns="http://www.opengis.net/kml/2.2">\n`;
    content += `<Document>\n`;
    content += `\t<name>${this.escapeXml(folderName)}</name>\n`;
    content += this.generateStyles();

    for (const point of points) {
      content += `\t<Placemark>\n`;
      content += `\t\t<name>${this.escapeXml(point.serialNumber)}</name>\n`;
      content += `\t\t<description>${this.escapeXml(point.description)}</description>\n`;
      content += `<styleUrl>#defaultStyle</styleUrl>\n`;
      content += `\t\t<Point>\n`;
      // Google Earth usa el formato (longitude/latitude/altitude)
      content += `\t\t\t<coordinates>${point.longitude},${point.latitude},0</coordinates>\n`;
      content += `\t\t</Point>\n`;
      content += `\t</Placemark>\n`;
    }

    content += `</Document>\n`;
    content += `</kml>`;

    return content;
  }

  /**
   * Genera estilos personalizados para los marcadores
   */
  private generateStyles(): string {
    return `    <Style id="defaultStyle">
      <IconStyle>
        <color>ff0000ff</color>
        <scale>1.0</scale>
        <Icon>
          <href>http://maps.google.com/mapfiles/kml/pushpin/red-pushpin.png</href>
        </Icon>
      </IconStyle>
      <LabelStyle>
        <color>ffffffff</color>
        <scale>1.0</scale>
      </LabelStyle>
    </Style>\n\n`;
  }

  private escapeXml(text: string | number): string {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private saveKmlFile(content: string): string {
    try {
      const tempDir = mkdtempSync(join(tmpdir(), 'kml-'));
      const filename = `coordenadas-${randomUUID()}.kml`;
      const filePath = join(tempDir, filename);

      writeFileSync(filePath, content, 'utf-8');

      return filePath;
    } catch (error) {
      throw new FileSystemException('Escritura de archivo KML', 'temp', error as Error);
    }
  }
}
