/**
 * RedisTokenStore
 *
 * Implementación de TokenStore usando Redis como backend.
 *
 * Implementación de TokenStore usando Redis como backend.
 * Almacena los JTIs de tokens revocados con un TTL igual
 * al tiempo restante de vida del token.
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

import { TokenStore } from '../interfaces/token-store.interface';

@Injectable()
export class RedisTokenStore implements TokenStore {
  private readonly logger = new Logger(RedisTokenStore.name);
  private readonly redis: Redis;

  constructor(private readonly configService: ConfigService) {
    try {
      // Configuración para Redis Standalone
      this.redis = new Redis({
        host: this.configService.get<string>('REDIS_HOST', 'localhost'),
        port: this.configService.get<number>('REDIS_PORT', 6379),
        password: this.configService.get<string>('REDIS_PASSWORD'),
        db: this.configService.get<number>('REDIS_DB', 0),
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 200, 2000);
          this.logger.warn(`Reintentando conexión a Redis en ${delay}ms`);
          return delay;
        },
      });

      this.logger.log('Inicializando Redis');

      // Eventos
      this.redis.on('connect', () => {
        this.logger.log('Conectado a Redis para gestión de blacklist');
      });

      this.redis.on('error', (err: Error) => {
        this.logger.error('Error en la conexión a Redis', err.message);
      });
    } catch (error) {
      this.logger.error(
        'Falló la inicialización de Redis',
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  }

  async isTokenRevoked(jti: string): Promise<boolean> {
    try {
      const result = await this.redis.get(`revoked:${jti}`);
      return result === 'true';
    } catch (err) {
      this.logger.error(`Error verificando token revocado: ${jti}`, (err as Error).message);
      throw err;
    }
  }
  async revokeToken(jti: string, exp: number): Promise<void> {
    try {
      const ttl = exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await this.redis.set(`revoked:${jti}`, 'true', 'EX', ttl);
        this.logger.log(`Token ${jti} revocado. TTL = ${ttl} segundos`);
      } else {
        this.logger.warn(`No se revocó token ${jti} porque ya está expirado (exp=${exp})`);
      }
    } catch (err) {
      this.logger.error(`Error revocando token ${jti}`, (err as Error).message);
      throw err;
    }
  }
}
