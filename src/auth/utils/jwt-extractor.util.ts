/**
 * extractJwtFromHeaderOrCookie
 *
 * Extrae el JWT de la request.
 *
 * Flujo:
 * 1. Revisa el header "Authorization: Bearer <token>".
 * 3. Retorna el token.
 */

import { Request } from 'express';

/**
 * Extrae el token JWT del encabezado (Authorization).
 *
 * Formato esperado:
 * - Authorization: Bearer <token>
 *
 * @param req - Objeto Request de Express
 * @returns Token JWT o null si no se encuentra
 */
export function extractJwtFromRequest(req: Request): string | null {
  if (!req.headers || !req.headers.authorization) {
    return null;
  }

  const [scheme, token] = req.headers.authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return null;
  }

  return token;
}
