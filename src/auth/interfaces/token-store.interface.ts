/**
 * TokenStore
 *
 * Interfaz que define un contrato para almacenamiento y validación
 * de tokens JWT revocados (blacklist).
 *
 * Permite implementar diferentes backends: Redis, base de datos, etc.
 */

export interface TokenStore {
  /**
   * Verifica si un token fue revocado.
   *
   * @param jti - Identificador único del token (JWT ID).
   * @returns true si el token está revocado, false en caso contrario.
   */
  isTokenRevoked(jti: string): Promise<boolean>;

  /**
   * Revoca un token insertando su jti en el almacenamiento.
   *
   * @param jti - Identificador único del token (JWT ID).
   * @param exp - Epoch (segundos) de expiración del token.
   */
  revokeToken(jti: string, exp: number): Promise<void>;
}
