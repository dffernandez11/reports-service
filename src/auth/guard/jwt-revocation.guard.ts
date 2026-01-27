/**
 * JwtRevocationGuard
 *
 * Guard que valida si un token JWT ha sido revocado usando Redis.
 * - Requiere que JwtAuthGuard ya haya validado el token y cargado el payload en req.user.
 * - Consulta en Redis si el `jti` del token está en blacklist.
 *
 * Ejemplo de uso combinado:
 * ```typescript
 * @UseGuards(JwtAuthGuard, JwtRevocationGuard)
 * @Get('secure-data')
 * getData(@CurrentUser() user: JwtPayload) {
 *   return { message: 'Acceso permitido', user };
 * }
 * ```
 */

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { TokenValidationService } from '../services/token-validation.service';

@Injectable()
export class JwtRevocationGuard implements CanActivate {
  private readonly logger = new Logger(JwtRevocationGuard.name);

  constructor(private readonly tokenValidationService: TokenValidationService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as JwtPayload | undefined;

    if (!user) {
      this.logger.debug('Solicitud sin usuario autenticado');
      throw new UnauthorizedException('Token inválido');
    }

    if (!user.jti) {
      this.logger.debug('EL payload no contiene un "jti" válido');
      throw new UnauthorizedException('Token inválido');
    }

    // Validar revocación del token en Redis
    const revoked = await this.tokenValidationService.isTokenRevoked(user.jti);

    if (revoked) {
      this.logger.warn(`Token revocado detectado: (jti=${user.jti})`);
      throw new UnauthorizedException('Token revocado');
    }

    return true;
  }
}
