import { Inject, Injectable, Logger } from '@nestjs/common';
import { TOKEN_STORE } from '../constants/token-store.constant';
import { TokenStore } from '../interfaces/token-store.interface';

@Injectable()
export class TokenValidationService {
  private readonly logger = new Logger(TokenValidationService.name);

  constructor(@Inject(TOKEN_STORE) private readonly tokenStore: TokenStore) {}

  /**
   * Verifica si un token (identificado por su JTI) está revocado.
   *
   * @param jti - Identificador único del token (JWT ID).
   * @returns true si está revocado, false en caso contrario.
   */
  async isTokenRevoked(jti: string): Promise<boolean> {
    const revoked = await this.tokenStore.isTokenRevoked(jti);

    if (revoked) {
      this.logger.debug(`El token con jti=${jti} está marcado como revocado.`);
    }

    return revoked;
  }

  async revokeToken(jti: string, exp: number): Promise<void> {
    await this.tokenStore.revokeToken(jti, exp);
    this.logger.debug(`Token con jti=${jti} revocado hasta exp=${exp}`);
  }
}
