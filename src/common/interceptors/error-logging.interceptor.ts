import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { catchError, Observable, throwError } from 'rxjs';
import { ReportException } from '../exceptions/report.exception';

@Injectable()
export class ErrorLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('ErrorLogging');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url, ip, headers } = request;

    return next.handle().pipe(
      catchError((error: Error | ReportException) => {
        const errorContext = {
          timestamp: new Date().toISOString(),
          method,
          url,
          ip,
          userAgent: headers['user-agent'],
          errorType: error.constructor.name,
        };

        if (error instanceof ReportException) {
          this.logger.error(
            `[${error.errorCode}] ${error.message}`,
            JSON.stringify({
              ...errorContext,
              errorCode: error.errorCode,
              statusCode: error.getStatus(),
              details: error.details,
            }),
          );
        } else {
          this.logger.error(
            `Error inesperado: ${error.message}`,
            error.stack,
            JSON.stringify(errorContext),
          );
        }

        return throwError(() => error);
      }),
    );
  }
}
