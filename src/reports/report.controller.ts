import {
  Controller,
  Get,
  Logger,
  Param,
  Query,
  Req,
  Res,
  StreamableFile,
  UseInterceptors,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { createReadStream } from 'fs';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ErrorLoggingInterceptor } from 'src/common/interceptors/error-logging.interceptor';

import { ReportService } from './report.service';
import { TempFileManagerService } from 'src/common/services/temp-file-manager.service';
import { ExportReportDto } from './dto/export-report.dto';
import { DownloadResponseDto } from './dto/download-response.dto';

@Controller('reports')
@ApiTags('Reportes')
@UseInterceptors(ErrorLoggingInterceptor)
export class ReportController {
  private readonly logger = new Logger(ReportController.name);
  private readonly TOKEN_TTL_MS = 1 * 60 * 60 * 1000; // 1 hora

  constructor(
    private readonly reportService: ReportService,
    private readonly tempFileManager: TempFileManagerService,
  ) {}

  @Get('poles/generate-excel')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @ApiOperation({
    summary: 'Generar reporte Excel de Postes y obtener URL de descarga',
    description:
      'Genera un archivo Excel con información de Postes y retorna una URL temporal para descragarlo. La URL expira en 1 hora',
  })
  @ApiResponse({
    status: 200,
    description: 'URL de descarga generada exitosamente',
    type: DownloadResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No se encontraron datos con los filtros aplicados' })
  @ApiResponse({ status: 500, description: 'Error interno al generar el reporte' })
  async generatePoleExcelFile(
    @Query() filters: ExportReportDto,
    @Req() req: Request,
  ): Promise<DownloadResponseDto> {
    try {
      const hasFilters = Object.keys(filters).length > 0;
      const logMessage = hasFilters
        ? `Generando Excel de Postes con filtros: ${JSON.stringify(filters)}`
        : 'Generando Excel de TODOS los Postes';

      this.logger.log(logMessage);

      // Generar archivo (síncrono por ahora)
      const filePath = await this.reportService.generatePoleExcelReport(filters);
      const fileName = `reporte-postes-${new Date().toISOString().split('T')[0]}.xlsx`;
      const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      // Registrar archivo con token
      const { token, expiresAt, fileSize } = await this.tempFileManager.registerTempFileWithToken(
        filePath,
        fileName,
        contentType,
        this.TOKEN_TTL_MS,
      );

      // Construir URL completa
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const downloadUrl = `${baseUrl}/api/v1/reports/download/${token}`;

      this.logger.log(`Reporte generado exitosamente | Token: ${token} | Archivo: ${fileName}`);

      // Retornar respuesta JSON
      return {
        downloadUrl,
        token,
        expiresAt: expiresAt.toISOString(),
        expiresIn: Math.floor(this.TOKEN_TTL_MS / 1000),
        fileName,
        status: 'ready',
        fileSize,
      };
    } catch (err) {
      this.logger.error(`[REPORT-EXCEL] Error al generar reporte: ${(err as Error)?.message}`);
      throw err;
    }
  }

  @Get('manhole/generate-excel')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @ApiOperation({
    summary: 'Generar reporte Excel de Recámaras y obtener URL de descarga',
    description:
      'Genera un archivo Excel con información de recámaras y retorna una URL temporal para descargarlo. La URL expira en 1 hora.',
  })
  @ApiResponse({
    status: 200,
    description: 'URL de descarga generada exitosamente',
    type: DownloadResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No se encontraron datos con los filtros aplicados' })
  @ApiResponse({ status: 500, description: 'Error interno al generar el reporte' })
  async generateManholeExcelFile(
    @Query() filters: ExportReportDto,
    @Req() req: Request,
  ): Promise<DownloadResponseDto> {
    try {
      const hasFilters = Object.keys(filters).length > 0;
      const logMessage = hasFilters
        ? `Generando Excel de Recámaras con filtros: ${JSON.stringify(filters)}`
        : 'Generando Excel de TODAS las Recámaras';

      this.logger.log(logMessage);

      const filePath = await this.reportService.generateManholeExcelReport(filters);
      const fileName = `reporte-recamaras-${new Date().toISOString().split('T')[0]}.xlsx`;
      const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      const { token, expiresAt, fileSize } = await this.tempFileManager.registerTempFileWithToken(
        filePath,
        fileName,
        contentType,
        this.TOKEN_TTL_MS,
      );

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const downloadUrl = `${baseUrl}/api/v1/reports/download/${token}`;

      this.logger.log(`Reporte generado exitosamente | Token: ${token} | Archivo: ${fileName}`);

      return {
        downloadUrl,
        token,
        expiresAt: expiresAt.toISOString(),
        expiresIn: Math.floor(this.TOKEN_TTL_MS / 1000),
        fileName,
        status: 'ready',
        fileSize,
      };
    } catch (err) {
      this.logger.error(`[REPORT-EXCEL] Error al generar reporte: ${(err as Error)?.message}`);
      throw err;
    }
  }

  @Get('poles/generate-kml')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @ApiOperation({
    summary: 'Exportar coordenadas de Postes en KML',
    description:
      'Genera un archivo KML con coordenadas de postes y retorna una URL temporal para descargarlo. La URL expira en 1 hora.',
  })
  @ApiResponse({
    status: 200,
    description: 'URL de descarga generada exitosamente',
    type: DownloadResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No se encontraron postes con coordenadas válidas' })
  @ApiResponse({ status: 500, description: 'Error interno al generar el archivo' })
  async generatePolesKmlFile(
    @Query() filters: ExportReportDto,
    @Req() req: Request,
  ): Promise<DownloadResponseDto> {
    try {
      const hasFilters = Object.keys(filters).length > 0;
      const logMessage = hasFilters
        ? `Generando KML de Postes con filtros: ${JSON.stringify(filters)}`
        : 'Generando KML de TODOS los postes';

      this.logger.log(logMessage);

      const filePath = await this.reportService.generatePoleKmlReport(filters);
      const fileName = `postes-coordenadas-${new Date().toISOString().split('T')[0]}.kml`;
      const contentType = 'application/vnd.google-earth.kml+xml';

      const { token, expiresAt, fileSize } = await this.tempFileManager.registerTempFileWithToken(
        filePath,
        fileName,
        contentType,
        this.TOKEN_TTL_MS,
      );

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const downloadUrl = `${baseUrl}/reports/download/${token}`;

      this.logger.log(`Archivo KML generado exitosamente | Token: ${token} | Archivo: ${fileName}`);

      return {
        downloadUrl,
        token,
        expiresAt: expiresAt.toISOString(),
        expiresIn: Math.floor(this.TOKEN_TTL_MS / 1000),
        fileName,
        status: 'ready',
        fileSize,
      };
    } catch (err) {
      this.logger.error(`[KML_FILE] Error al generar archivo: ${(err as Error)?.message}`);
      throw err;
    }
  }

  @Get('manholes/generate-kml')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @ApiOperation({
    summary: 'Exportar coordenadas de Recámaras en KML',
    description:
      'Genera un archivo KML con coordenadas de recámaras y retorna una URL temporal para descargarlo. La URL expira en 1 hora.',
  })
  @ApiResponse({
    status: 200,
    description: 'URL de descarga generada exitosamente',
    type: DownloadResponseDto,
  })
  @ApiResponse({ status: 404, description: 'No se encontraron recámaras con coordenadas válidas' })
  @ApiResponse({ status: 500, description: 'Error interno al generar el archivo' })
  async generateManholesKmlFile(
    @Query() filters: ExportReportDto,
    @Req() req: Request,
  ): Promise<DownloadResponseDto> {
    try {
      const hasFilters = Object.keys(filters).length > 0;
      const logMessage = hasFilters
        ? `Generando KML de Recámaras con filtros: ${JSON.stringify(filters)}`
        : 'Generando KML de TODAS las recámaras';

      this.logger.log(logMessage);

      const filePath = await this.reportService.generateManholeKmlReport(filters);
      const fileName = `recamaras-coordenadas-${new Date().toISOString().split('T')[0]}.kml`;
      const contentType = 'application/vnd.google-earth.kml+xml';

      const { token, expiresAt, fileSize } = await this.tempFileManager.registerTempFileWithToken(
        filePath,
        fileName,
        contentType,
        this.TOKEN_TTL_MS,
      );

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const downloadUrl = `${baseUrl}/reports/download/${token}`;

      this.logger.log(`Archivo KML generado exitosamente | Token: ${token} | Archivo: ${fileName}`);

      return {
        downloadUrl,
        token,
        expiresAt: expiresAt.toISOString(),
        expiresIn: Math.floor(this.TOKEN_TTL_MS / 1000),
        fileName,
        status: 'ready',
        fileSize,
      };
    } catch (err) {
      this.logger.error(`[KML-FILE] Error al generar archivo: ${(err as Error)?.message}`);
      throw err;
    }
  }

  @Get('download/:token')
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiOperation({
    summary: 'Descargar archivo mediante token temporal',
    description:
      'Descarga el archivo asociado al token. El token es válido por 1 hora desde su generación. Un mismo token puede usuarse múltiples veces antes de expirar.',
  })
  @ApiParam({
    name: 'token',
    description: 'Token UUID v4 obtenido al general el reporte',
    example: 'a1b2c3d4-5678-90ab-cdef-1234567890ab',
  })
  @ApiResponse({ status: 200, description: 'Archivo descargado exitosamente' })
  @ApiResponse({ status: 404, description: 'Token inválido o archivo no encontrado' })
  @ApiResponse({ status: 410, description: 'El enlace de descarga ha expirado' })
  @ApiResponse({ status: 500, description: 'Error interno al procesar la descarga' })
  downloadFileByToken(
    @Param('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ): StreamableFile {
    try {
      this.logger.log(`Solicitud de descarga | Token: ${token}`);

      // Validar token y obtener metadata del archivo
      const tempFile = this.tempFileManager.validateAndGetFile(token);

      // Configurar headers de respuesta
      res.set({
        'Content-Type': tempFile.contentType,
        'Content-Disposition': `attachment; filename="${tempFile.fileName}"`,
        'X-File-Token': token,
        'X-File-Expires': tempFile.expiresAt.toISOString(),
      });

      // Agregar Content-Length si está disponible
      if (tempFile.fileSize) {
        res.set('Content-Length', tempFile.fileSize.toString());
      }

      // Crear stream del archivo
      const fileStream = createReadStream(tempFile.path);

      // Manejar error del stream
      fileStream.on('error', (error) => {
        this.logger.error(
          `Error en stream de descarga | Token: ${token} | Error: ${error.message}`,
        );
      });

      // Log cuando termina la descarga
      fileStream.on('close', () => {
        this.logger.log(`Descarga completada | Token: ${token} | Archivo: ${tempFile.fileName}`);
      });

      // NOTA: NO se elimina el archivo aquí para permitir múltiples descargas
      // EL archivo se eliminará automáticamente cuando expire el TTL

      return new StreamableFile(fileStream);
    } catch (err) {
      this.logger.error(
        `Error al descargar archivo | Token: ${token} | Error: ${(err as Error).message}`,
      );
      throw err;
    }
  }
}
