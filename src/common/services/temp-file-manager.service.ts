import {
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { access, unlink, stat } from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';

/**
 * Interfaz extendida para archivos temporales con token
 */
interface TempFile {
  path: string;
  token: string;
  fileName: string;
  contentType: string;
  createdAt: Date;
  expiresAt: Date;
  cleanupTimeout: NodeJS.Timeout;
  fileSize?: number;
}

/**
 * TempFileManagerService
 *
 * - Soporte para tokens UUID únicos
 * - TTL configurable por archivo
 * - Validación de expiración
 * - Mapeo token -> path para búsqueda rápida
 * - Metadata adicional (fileName, contentType, fileSize)
 */
@Injectable()
export class TempFileManagerService implements OnModuleDestroy {
  private readonly logger = new Logger(TempFileManagerService.name);
  private readonly tempFiles = new Map<string, TempFile>();
  private readonly tokenToPath = new Map<string, string>();
  private readonly DEFAULT_TTL_MS = 1 * 60 * 60 * 1000; // 1 hora

  /**
   * Registra un archivo temporal CON token para descarga asíncrona
   *
   * @param filePath - Ruta absoluta del archivo generado
   * @param fileName - Nombre del archivo para descarga
   * @param contentType - MIME type del archivo
   * @param ttlMs - Tiempo de vida en milisegundos (default: 1 hora)
   * @returns - Obtejo con token y fecha de expiración
   */
  async registerTempFileWithToken(
    filePath: string,
    fileName: string,
    contentType: string,
    ttlMs: number = this.DEFAULT_TTL_MS,
  ): Promise<{ token: string; expiresAt: Date; fileSize?: number }> {
    if (!filePath) {
      throw new Error('filePath es requerido');
    }

    // Generar token único
    const token = uuidv4();
    const expiresAt = new Date(Date.now() + ttlMs);

    // Obtener tamañp del archivo
    let fileSize: number | undefined;
    try {
      const stats = await stat(filePath);
      fileSize = stats.size;
    } catch (error) {
      this.logger.error(
        `No se pudo obtener el tamaño del archivo ${filePath}: ${(error as Error).message}`,
      );
    }

    // Programar cleanup automático
    const cleanupTimeout = setTimeout(() => {
      this.cleanupFile(filePath).catch(() => {});
    }, ttlMs);

    // Crear registro
    const temFile: TempFile = {
      path: filePath,
      token,
      fileName,
      contentType,
      createdAt: new Date(),
      expiresAt,
      cleanupTimeout,
      fileSize,
    };

    // Registrar en ambos mapas
    this.tempFiles.set(filePath, temFile);
    this.tokenToPath.set(token, filePath);

    this.logger.log(
      `Archivo registrado | Token: ${token} | Archivo: ${fileName} | Expira: ${expiresAt.toISOString()} | Tamaño: ${fileSize ? `${(fileSize / 1024 / 1024).toFixed(2)}MB` : 'desconocido'}`,
    );

    return { token, expiresAt, fileSize };
  }

  /**
   * Valida un token y retorna información del archivo
   *
   * @param token - UUID del archivo
   * @returns - Información del archivo temporal
   * @throws - NotFoundException si el token no existe
   * @throws - GoneException si el archivo expiró
   */
  validateAndGetFile(token: string): TempFile {
    // Buscar ruta/path asociado al token
    const filePath = this.tokenToPath.get(token);

    if (!filePath) {
      this.logger.warn(`Token no encontrado o inválido: ${token}`);
      throw new NotFoundException('Token inválido o archivo no disponible');
    }

    // Obtener metadata del archivo
    const tempFile = this.tempFiles.get(filePath);

    if (!tempFile) {
      // Inconsistencia en mapas (no debería ocurrir)
      this.tokenToPath.delete(token);
      this.logger.error(`Inconsistencia detectada: token existe pero archivo no | Token: ${token}`);
      throw new NotFoundException('Archivo no encontrado');
    }

    // Validar que no haya expirado
    const now = new Date();
    if (now > tempFile.expiresAt) {
      this.logger.warn(
        `Intento de acceso a archivo expirado | Token: ${token} | Expiró: ${tempFile.expiresAt.toISOString()}`,
      );

      // Cleanup inmediato
      this.cleanupFile(filePath).catch(() => {});

      throw new GoneException(
        'El enlace de descarga ha expirado. Por favor, genere un nuevo reporte',
      );
    }

    this.logger.debug(
      `Toke validado exitosamente | Token: ${token} | Archivo: ${tempFile.fileName}`,
    );

    return tempFile;
  }

  /**
   * Obtiene información de un archivo sin invalidarlo (para consultas de estado)
   *
   * @param token - UUID del archivo
   * @returns - Información del archivo o null si no existe
   */
  getFileInfo(token: string): TempFile | null {
    const filePath = this.tokenToPath.get(token);
    if (!filePath) return null;

    const tempFile = this.tempFiles.get(filePath);
    if (!tempFile) return null;

    // Verificar si expiró
    if (new Date() > tempFile.expiresAt) {
      return null;
    }

    return tempFile;
  }

  /**
   * Registra un archivo temporal SIN token (legacy, para compatibilidad temporal).
   *
   * @deprecated - Usar registerTempFileWithToken() en su lugar
   */
  registerTempFile(filePath: string): void {
    if (!filePath) return;

    if (this.tempFiles.has(filePath)) {
      this.logger.debug(`[LEGACY] Archivo ya registrado: ${filePath}`);
      return;
    }

    const cleanupTimeout = setTimeout(
      () => {
        this.cleanupFile(filePath).catch(() => {});
      },
      5 * 60 * 1000, // 5 minutos para archivos legacy
    );

    // Registro simplificado sin token
    const tempFile: TempFile = {
      path: filePath,
      token: '', // Sin token
      fileName: '',
      contentType: '',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      cleanupTimeout,
    };

    this.tempFiles.set(filePath, tempFile);
    this.logger.debug(`[LEGACY] Archivo temporal registrado: ${filePath}`);
  }

  /**
   * Limpia un archivo inmediatamente
   *
   * @param filePath - Ruta del archivo a eliminar
   */
  async cleanupFile(filePath: string): Promise<void> {
    if (!filePath) return;

    const temFile = this.tempFiles.get(filePath);

    if (temFile) {
      // Cancelar timeout programado
      clearTimeout(temFile.cleanupTimeout);

      // Eliminar de ambos mapas
      this.tempFiles.delete(filePath);
      if (temFile.token) {
        this.tokenToPath.delete(temFile.token);
      }
    }

    // Eliminar archivo físico
    try {
      await access(filePath);
      await unlink(filePath);
      this.logger.log(`Archivo temporal eliminado: ${filePath}`);
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      if (error.code !== 'ENOENT') {
        this.logger.error(`Error al eliminar archivo ${filePath}: ${error.message}`);
      }
    }
  }

  /**
   * Obtiene estadísticas de archivos temporales
   */
  getStats(): {
    total: number;
    withToken: number;
    legacy: number;
    totalSizeMB: number;
    oldestFile?: string;
    oldestAge?: number;
  } {
    const total = this.tempFiles.size;
    let withToken = 0;
    let legacy = 0;
    let totalSizeMB = 0;
    let oldestFile: string | undefined;
    let oldestDate: Date | undefined;

    this.tempFiles.forEach((file) => {
      if (file.token) {
        withToken++;
      } else {
        legacy++;
      }

      if (file.fileSize) {
        totalSizeMB += file.fileSize;
      }

      if (!oldestDate || file.createdAt < oldestDate) {
        oldestDate = file.createdAt;
        oldestFile = file.path;
      }
    });

    return {
      total,
      withToken,
      legacy,
      totalSizeMB: totalSizeMB / 1024 / 1024,
      oldestFile,
      oldestAge: oldestDate ? Date.now() - oldestDate.getTime() : undefined,
    };
  }

  /**
   * Obtiene archivos que expirarán pronto
   *
   * @param thresholdMinutes - Umbral en minutos (default: 10 minutos)
   * @returns - Lista de archivos que expirarán pronto
   */
  getExpiringSoon(thresholdMinutes: number = 10): TempFile[] {
    const thresholdMs = Date.now() + thresholdMinutes * 60 * 1000;

    return Array.from(this.tempFiles.values()).filter(
      (file) => file.expiresAt.getTime() < thresholdMs && file.expiresAt.getTime() > Date.now(),
    );
  }

  /**
   * Limpia todos los archivos temporales al destruir el módulo
   */
  async onModuleDestroy(): Promise<void> {
    this.logger.log('Iniciando limpieza de archivos temporales pendientes...');

    const stats = this.getStats();
    this.logger.log(`Archivos a limpiar: ${stats.total} (${stats.totalSizeMB.toFixed(2)}MB)`);

    const cleanupPromises = Array.from(this.tempFiles.keys()).map((path) => this.cleanupFile(path));

    await Promise.allSettled(cleanupPromises);

    this.logger.log('Limpieza de archivos temporales completada.');
  }
}
