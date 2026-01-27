/**
 * JWKSUtil
 *
 * Utilidad para obtener claves públicas desde un endpoint JWKs.
 *  - Descarga y cachea el set de claves.
 *  - Convierte la clave correcta a formato PEM.
 *  - El kid proviene del header del JWT.
 */

import axios from 'axios';
import jwkToPem from 'jwk-to-pem';

interface JWK {
  kid: string;
  kty: 'RSA';
  use: string;
  alg: 'RS256';
  n: string;
  e: string;
}

interface JWKSResponse {
  keys: JWK[];
}

/**
 * Cache local en memoria de claves JWK convertidas a PEM.
 * Cada clave se guarda con su timestamp de obtención.
 */
type JWKSCache = {
  [kid: string]: {
    pem: string;
    fetchedAt: number;
  };
};

export class JWKSUtil {
  private static cache: JWKSCache = {};
  private static readonly cacheTtlMs = 10 * 60 * 1000; // 10 minutos
  private static readonly maxRetries = 3; // Número de reintentos
  private static readonly backoffBaseMs = 200; // Backoff inicial

  static async getPublicKeyFromJWKS(jwksUri: string, kid: string): Promise<string> {
    const now = Date.now();
    const cached = this.cache[kid];

    // 1. Revisar caché por kid
    if (cached && now - cached.fetchedAt < this.cacheTtlMs) {
      return cached.pem;
    }

    // 2. Descargar JWKs desde el endpoint con reintentos/backoff
    const jwks = await this.fetchJWKSWithRetry(jwksUri);

    if (!jwks || !Array.isArray(jwks.keys)) {
      throw new Error('Formato inválido de JWKS');
    }

    // 3. Buscar la clave con el kid correcto y validar tipo/algoritmo
    const jwk = jwks.keys.find(
      (key) => key.kid === kid && key.kty === 'RSA' && key.alg === 'RS256',
    );

    if (!jwk) {
      throw new Error(`No se encontró la clave con kid=${kid}`);
    }

    // 4. Convertir JWK → PEM
    const pem = jwkToPem({
      kty: jwk.kty,
      n: jwk.n,
      e: jwk.e,
    });

    // 5. Guardar en caché con timestamp
    this.cache[kid] = { pem, fetchedAt: now };

    return pem;
  }

  /**
   * Descarga el JWKS remoto con reintentos y backoff exponencial.
   *
   * @param jwksUri - URI del endpoint JWKS.
   * @returns Objeto JWKSResponse válido.
   */
  private static async fetchJWKSWithRetry(jwksUri: string): Promise<JWKSResponse> {
    let attempt = 0;
    let lastError: unknown;

    while (attempt < this.maxRetries) {
      try {
        const response = await axios.get<JWKSResponse>(jwksUri, {
          timeout: 3000, // 3 seg
        });
        return response.data;
      } catch (err) {
        lastError = err;
        attempt++;

        // Calcular backoff exponencial con jitter
        const delay = this.backoffBaseMs * Math.pow(2, attempt) + Math.random() * 100;

        if (attempt < this.maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(
      `Error obteniendo JWKS esde ${jwksUri} tras ${this.maxRetries} intentos: ${String(lastError)}`,
    );
  }
}
