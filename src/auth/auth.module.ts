/**
 * AuthModule
 *
 * Responsabilidades:
 *  - Configura Passport y JwtModule en modo de verificación.
 *  - Expone la estrategia JwtStrategy para proteger endpoints.
 *
 * Notas:
 *  - Este módulo NO genera tokens.
 *  - Solo valida tokens firmados por `user-auth-service`.
 */

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { JwtStrategy } from './strategies/jwt.strategy';

import { TokenValidationService } from './services/token-validation.service';
import { RedisTokenStore } from './services/redis-token-store.service';

import { TOKEN_STORE } from './constants/token-store.constant';

@Module({
  imports: [
    PassportModule,
    // JwtModule se registra "vacío" por que la clave pública se obtiene dinámicamente
    JwtModule.register({}),
  ],
  providers: [
    JwtStrategy,
    TokenValidationService,
    RedisTokenStore,
    {
      provide: TOKEN_STORE,
      useExisting: RedisTokenStore,
    },
  ],
  exports: [JwtModule, JwtStrategy, TokenValidationService],
})
export class AuthModule {}
