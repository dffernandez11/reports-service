/**
 * Filtro global para centralizar el manejo de excepcioones en la app.
 *
 * Responsabilidades:
 *  - Captura cualquier excepción no controlada en la app NestJS.
 *  - Unifica el formato de la respuesta de error en JSON.
 *  - Registra detalles del error para auditoría y depuración.
 */

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'Error';

    // Caso: HttpException (NestJS)
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res != null) {
        const r = res as { message?: unknown; error?: unknown };

        if (typeof r.message === 'string') {
          message = r.message;
        }
        if (typeof r.error === 'string') {
          error = r.error ?? error;
        }
      }
    }
    // Caso: Error estándar (JS/TS)
    else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;
    }

    // Logging interno para auditoría
    if (exception instanceof Error && exception.stack) {
      this.logger.error(
        `Error ${status} en ${request.method} ${request.url}: ${message}`,
        exception.stack,
      );
    } else {
      this.logger.error(`Error ${status} en ${request.method} ${request.url}: ${message}`);
    }

    // Respuesta JSON
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      error,
      message,
    });
  }
}
