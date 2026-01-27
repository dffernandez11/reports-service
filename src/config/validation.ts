/**
 * validationSchema
 *
 * Esquema de validación de variables de entorno.
 *
 * Este esquema asegura que todas las variables críticas para el servicio
 * (base de datos, Redis, JWT/JWKS) estén correctamente definidas.
 *
 * Recomendación: Mantener este archivo actualizado cada vez que se agreguen
 * nuevas variables de entorno críticas para producción.
 */

import * as Joi from 'joi';

export const validationSchema = Joi.object({
  // Entorno de ejecución
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),

  // Puerto del servidor NestJS
  PORT: Joi.number().default(3033),

  // Configuración PostgreSQL
  DB_HOST: Joi.string().required().messages({
    'any.required': 'La variable DB_HOST es obligatoria',
  }),
  DB_PORT: Joi.number().default(5432).messages({
    'number.base': 'DB_PORT debe ser un número válido',
  }),
  DB_USER: Joi.string().required().messages({
    'any.required': 'La variable DB_USER es obligatoria',
  }),
  DB_PASSWORD: Joi.string().required().messages({
    'any.required': 'La variable DB_PASSWORD es obligatoria',
  }),
  DB_NAME: Joi.string().required().messages({
    'any.required': 'La variable DB_NAME es obligatoria',
  }),

  // Configuración JWT | JWKS
  JWKS_URI: Joi.string().required().messages({
    'any.required': 'Debe definirse JWKS_URI para obtener las claves públicas JWT',
  }),
  JWT_ISSUER: Joi.string().required().messages({
    'any.required': 'La variable JWT_ISSUER es obligatoria',
  }),
  JWT_AUDIENCE: Joi.string().required().messages({
    'any.required': 'La variable JWT_AUDIENCE es obligatoria',
  }),

  // Configuración Redis
  REDIS_HOST: Joi.string().required().messages({
    'any.required': 'La variable REDIS_HOST es obligatoria',
  }),
  REDIS_PORT: Joi.number().default(6379).messages({
    'number.base': 'REDIS_PORT debe ser un número válido',
  }),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().default(0).required().messages({
    'number.base': 'REDIS_DB debe ser un número válido',
  }),

  // Configuración Rate Limiting
  RATE_LIMIT_TTL: Joi.number().required().messages({
    'number.base': 'RATE_LIMIT_TTL debe ser un número válido',
  }),
  RATE_LIMIT_MAX: Joi.number().required().messages({
    'number.base': 'RATE_LIMIT_MAX debe ser un número válido',
  }),
});
