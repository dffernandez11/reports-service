import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Excepción base para todos los errores del módulo de reportes
 */
export class ReportException extends HttpException {
  constructor(
    message: string,
    status: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly errorCode?: string,
    public readonly details?: Record<string, any>,
  ) {
    super(
      {
        message,
        errorCode,
        statusCode: status,
        timestamp: new Date().toISOString(),
        ...(details && { details }),
      },
      status,
    );
  }
}

export class ReportGenerationException extends ReportException {
  constructor(reportType: string, reason: string, details?: Record<string, any>) {
    super(
      `Error al generar reporte de ${reportType}: ${reason}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'REPORT_GENERATION_ERROR',
      details,
    );
  }
}

export class TemplateNotFoundException extends ReportException {
  constructor(templatePath: string) {
    super(
      'No se encontró la plantilla requerida para generar el reporte',
      HttpStatus.NOT_FOUND,
      'TEMPLATE_NOT_FOUND',
      { templatePath: templatePath.replace(process.cwd(), '[ROOT]') },
    );
  }
}

export class NoDataFoundException extends ReportException {
  constructor(entityType: string, filters?: Record<string, any>) {
    super(
      `No se encontraron datos de ${entityType} para exportar`,
      HttpStatus.NOT_FOUND,
      'NO_DATA_FOUND',
      { entityType, filters },
    );
  }
}

export class InvalidCoordinatesException extends ReportException {
  constructor(entityId: string, entityType: string) {
    super(
      `Coordenadas inválidas para ${entityType}`,
      HttpStatus.UNPROCESSABLE_ENTITY,
      'INVALID_COORDINATES',
      { entityId, entityType },
    );
  }
}

export class FileSystemException extends ReportException {
  constructor(operation: string, path: string, originalError: Error) {
    super(
      `Error de sistema de archivos durante ${operation}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'FILE_SYSTEM_ERROR',
      {
        operation,
        path: path.replace(process.cwd(), '[ROOT]'),
        errorMessage: originalError.message,
      },
    );
  }
}

export class DatabaseQueryException extends ReportException {
  constructor(entityType: string, operation: string, originalError: Error) {
    super(
      `Error al consultar ${entityType}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'DATABASE_QUERY_ERROR',
      {
        entityType,
        operation,
        errorType: originalError.name,
      },
    );
  }
}
