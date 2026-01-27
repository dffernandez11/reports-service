/**
 * Middleware global para sanitizar entradas y prevenir ataques de inyección (XSS).
 * Aplica limpieza recursiva a `req.body`, `req.query` y `req.params`.
 */

import { NextFunction, Request, Response } from 'express';
import * as xss from 'xss';

export function sanitizeMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const sanitize = (input: Record<string, unknown>): Record<string, unknown> => {
    const target: Record<string, unknown> = {};

    for (const key of Object.keys(input)) {
      const value = input[key];

      if (typeof value === 'string') {
        target[key] = xss.default(value, {
          whiteList: {}, // No permitir etiquetas HTML
          stripIgnoreTag: true,
          stripIgnoreTagBody: ['script'], // Eliminar <script> y su contenido
        });
      } else if (value && typeof value === 'object') {
        target[key] = sanitize(value as Record<string, unknown>);
      } else {
        target[key] = value;
      }
    }

    return target;
  };

  if (req.body && typeof req.body === 'object') {
    req.body = sanitize(req.body as Record<string, unknown>);
  }

  if (req.query && typeof req.query === 'object') {
    sanitize(req.query); // Casting seguro para ParsedQs
  }

  if (req.params && typeof req.params === 'object') {
    sanitize(req.params); // Casting seguro para ParamDictionary
  }

  next();
}
