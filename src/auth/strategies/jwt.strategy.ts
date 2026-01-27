import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, StrategyOptionsWithRequest } from 'passport-jwt';

import { extractJwtFromRequest } from '../utils/jwt-extractor.util';
import { JWKSUtil } from '../utils/jwks.util';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

interface JwtHeader {
  alg: string;
  typ?: string;
  kid: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);
  private readonly jwksUri: string;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(private readonly configService: ConfigService) {
    const opts: StrategyOptionsWithRequest = {
      jwtFromRequest: extractJwtFromRequest,
      ignoreExpiration: false,
      algorithms: ['RS256'],
      passReqToCallback: true,
      secretOrKeyProvider: (
        _req: Request,
        rawJwtToken: string,
        done: (err: any, secretOrKey?: string | Buffer) => void,
      ): void => {
        try {
          // 1. Extraer y parsear header del token JWT
          const parts = rawJwtToken.split('.');
          if (parts.length < 2) {
            return done(new Error('Token con formato inválido'));
          }

          const headerJson = this.decodeBase64Url(parts[0]);
          let header: JwtHeader;

          try {
            const parsed = JSON.parse(headerJson) as Partial<JwtHeader>;

            if (!parsed?.kid) {
              return done(new Error('Header JWT inválido o sin "kid"'));
            }

            header = {
              alg: parsed.alg ?? '',
              kid: parsed.kid,
              typ: parsed.typ,
            };
          } catch {
            return done(new Error('No se pudo parsear el header del token'));
          }

          // 2. Obtener clave pública desde JWKS
          JWKSUtil.getPublicKeyFromJWKS(this.configService.get<string>('JWKS_URI', ''), header.kid)
            .then((pem) => {
              this.logger.debug(`Clave pública obtenida para kid=${header.kid}`);
              done(null, pem);
            })
            .catch((err) => {
              done(err);
            });
        } catch (err) {
          done(err as Error);
        }
      },
    };

    super(opts);

    this.jwksUri = this.configService.get<string>('JWKS_URI', '');
    this.issuer = this.configService.get<string>('JWT_ISSUER', '');
    this.audience = this.configService.get<string>('JWT_AUDIENCE', '');
  }

  /**
   * Decodifica un string base64url a UTF-8.
   *
   * @param input - Cadena base64Url (ej. header de JWT).
   */
  private decodeBase64Url(input: string): string {
    // Normalizar a base 64 estándar
    let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }

    return Buffer.from(base64, 'base64').toString('utf-8');
  }

  /**
   * Valida el token recibido comparando issuer/audience contra los valores esperados.
   *
   * @param _req - Request actual, usado para acceder al header del JWT
   * @param payload - Contenido decodificado del JWT (claims estándar + custom)
   */
  validate(_req: Request, payload: JwtPayload): JwtPayload {
    if (this.issuer && payload.iss !== this.issuer) {
      this.logger.warn(`Issuer inválido: esperado=${this.issuer}, recibido=${payload.iss}`);
      throw new UnauthorizedException('Issuer inválido');
    }

    if (this.audience && payload.aud !== this.audience) {
      this.logger.warn(`Audience inválido: esperado=${this.audience}, recibido=${payload.aud}`);
      throw new UnauthorizedException('Audience inválido');
    }

    return payload;
  }
}
