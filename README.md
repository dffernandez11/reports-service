# Reports Service

Microservicio para la generación y exportación de reportes de infraestructura de telecomunicaciones (postes y recámaras). Permite generar reportes en formato Excel y exportar coordenadas geográficas en formato KML.

## 📋 Tabla de Contenidos

- [Descripción](#descripción)
- [Arquitectura](#arquitectura)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Diccionario de Datos](#diccionario-de-datos)
- [Configuración](#configuración)
- [Instalación](#instalación)
- [Uso](#uso)
- [Tecnologías](#tecnologías)
- [Documentación de la API](#documentación-de-la-api)

## Descripción

El **Reports Service** es un microservicio desarrollado con NestJS que proporciona funcionalidades para:

- ✅ Generar reportes Excel de postes y recámaras con filtros opcionales
- ✅ Exportar coordenadas geográficas en formato KML para visualización en Google Earth
- ✅ Conversión automática de coordenadas UTM a geográficas (WGS84)
- ✅ Sistema de descarga mediante tokens temporales con TTL configurable
- ✅ Autenticación JWT con JWKS (JSON Web Key Set)
- ✅ Rate limiting y protección contra ataques XSS
- ✅ Manejo centralizado de errores y logging

## Arquitectura

```mermaid
graph TB
    Client[Cliente HTTP]

    subgraph "Reports Service"
        Controller[ReportController]
        Service[ReportService]
        Repository[InfrastructureDataRepository]

        subgraph "Generadores"
            ExcelPole[PoleExcelGenerator]
            ExcelManhole[ManholeExcelGenerator]
            KMLPole[PoleKmlExportService]
            KMLManhole[ManholeKmlExportService]
        end

        subgraph "Utilidades"
            TempFile[TempFileManagerService]
            Coordinates[CoordinatesConverterService]
        end

        subgraph "Seguridad"
            Sanitize[SanitizeMiddleware]
            ExceptionFilter[AllExceptionsFilter]
            Throttler[ThrottlerGuard]
        end
    end

    DB[(PostgreSQL)]
    Redis[(Redis)]

    Client -->|HTTP Request| Sanitize
    Sanitize --> Throttler
    Throttler --> Controller
    Controller --> Service
    Service --> Repository
    Service --> ExcelPole
    Service --> ExcelManhole
    Service --> KMLPole
    Service --> KMLManhole

    ExcelPole --> TempFile
    ExcelManhole --> TempFile
    KMLPole --> Coordinates
    KMLManhole --> Coordinates

    Repository --> DB
    TempFile --> Redis

    Controller -.->|Error Handling| ExceptionFilter
```

## Estructura del Proyecto

```
reports-service/
├── src/
│   ├── app.module.ts                    # Módulo principal de la aplicación
│   ├── main.ts                          # Punto de entrada, configuración global
│   │
│   ├── auth/                            # Módulo de autenticación JWT
│   │   ├── auth.module.ts
│   │   ├── constants/
│   │   │   └── token-store.constant.ts
│   │   ├── guard/
│   │   │   ├── jwt-auth.guard.ts        # Guard para proteger endpoints
│   │   │   └── jwt-revocation.guard.ts  # Validación de tokens revocados
│   │   ├── interfaces/
│   │   │   ├── jwt-payload.interface.ts
│   │   │   └── token-store.interface.ts
│   │   ├── services/
│   │   │   ├── redis-token-store.service.ts
│   │   │   └── token-validation.service.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts          # Estrategia Passport JWT
│   │   └── utils/
│   │       ├── jwks.util.ts             # Obtención de claves públicas JWKS
│   │       └── jwt-extractor.util.ts
│   │
│   ├── common/                          # Módulo de utilidades compartidas
│   │   ├── exceptions/
│   │   │   └── report.exception.ts      # Excepciones personalizadas
│   │   ├── filters/
│   │   │   └── all-exceptions.filter.ts # Filtro global de excepciones
│   │   ├── interceptors/
│   │   │   └── error-logging.interceptor.ts
│   │   ├── middleware/
│   │   │   └── sanitize.middleware.ts   # Sanitización XSS
│   │   └── services/
│   │       ├── coordinates-converter.service.ts  # Conversión UTM ↔ Geográficas
│   │       └── temp-file-manager.service.ts      # Gestión de archivos temporales
│   │
│   ├── config/                          # Configuración de la aplicación
│   │   ├── throttler.config.ts          # Rate limiting
│   │   ├── typeorm.config.ts            # Conexión a PostgreSQL
│   │   └── validation.ts                # Validación de variables de entorno
│   │
│   └── reports/                         # Módulo principal de reportes
│       ├── report.module.ts
│       ├── report.controller.ts         # Endpoints REST
│       ├── report.service.ts            # Lógica de negocio
│       │
│       ├── dto/                         # Data Transfer Objects
│       │   ├── export-report.dto.ts     # Filtros de exportación
│       │   └── download-response.dto.ts # Respuesta de descarga
│       │
│       ├── entities/                    # Entidades TypeORM
│       │   ├── location.entity.ts       # Ubicaciones geográficas
│       │   ├── pole.entity.ts           # Postes
│       │   ├── manhole.entity.ts        # Recámaras
│       │   ├── operator.entity.ts       # Operadores
│       │   ├── pole-support.entity.ts   # Apoyos de postes
│       │   └── manhole-support.entity.ts # Apoyos de recámaras
│       │
│       ├── interfaces/                  # Interfaces TypeScript
│       │   ├── base-export-row.interface.ts
│       │   ├── kml-point.interface.ts
│       │   ├── manhole-export-row.interface.ts
│       │   └── pole-export-row.interface.ts
│       │
│       ├── mappers/                     # Transformación de datos
│       │   ├── base-export.mapper.ts
│       │   ├── manhole-export.mapper.ts
│       │   └── pole-export.mapper.ts
│       │
│       ├── repositories/
│       │   └── infrastructure-data.repository.ts  # Consultas a BD
│       │
│       └── services/
│           ├── exports/
│           │   ├── pole-kml-export.service.ts
│           │   └── manhole-kml-export.service.ts
│           └── generators/
│               ├── base-excel-generator.service.ts
│               ├── pole-excel-generator.service.ts
│               ├── manhole-excel-generator.service.ts
│               └── kml-generator.service.ts
│
├── templates/                           # Plantillas Excel
│   └── plantilla-recamaras.xlsx
│
├── .env                                 # Variables de entorno (local)
├── .env.example                         # Ejemplo de configuración
├── package.json
└── tsconfig.json
```

## Diccionario de Datos

### Entidad: `Location` (ubicacion)

Representa una ubicación geográfica con coordenadas UTM y geográficas.

| Campo          | Tipo             | Descripción                        | Restricciones     |
| -------------- | ---------------- | ---------------------------------- | ----------------- |
| `ubicacion_id` | UUID             | Identificador único                | PK, Auto-generado |
| `direccion`    | VARCHAR          | Dirección física                   | NOT NULL          |
| `descripcion`  | VARCHAR          | Descripción adicional              | Nullable          |
| `zona`         | VARCHAR          | Zona geográfica                    | NOT NULL, Indexed |
| `este`         | DOUBLE PRECISION | Coordenada X en UTM (metros Este)  | NOT NULL          |
| `norte`        | DOUBLE PRECISION | Coordenada Y en UTM (metros Norte) | NOT NULL          |
| `zona_utm`     | VARCHAR          | Zona UTM (ej: "18N")               | NOT NULL          |

**Restricción única:** Combinación de `(este, norte, zona_utm)`

---

### Entidad: `Pole` (postes)

Representa un poste de telecomunicaciones.

| Campo           | Tipo         | Descripción               | Restricciones               |
| --------------- | ------------ | ------------------------- | --------------------------- |
| `poste_id`      | UUID         | Identificador único       | PK, Auto-generado           |
| `numero_serial` | VARCHAR      | Número de serie del poste | UNIQUE, NOT NULL, Indexed   |
| `altura`        | DECIMAL(5,2) | Altura en metros          | NOT NULL, > 0, Max: 999.99  |
| `carga`         | DECIMAL(6,2) | Carga soportada           | NOT NULL, > 0, Max: 999.99  |
| `propiedad`     | VARCHAR      | Propietario del poste     | NOT NULL                    |
| `material`      | VARCHAR(50)  | Material de construcción  | NOT NULL, Indexed           |
| `estado`        | VARCHAR(50)  | Estado físico             | NOT NULL, Indexed           |
| `ruta_fotos`    | VARCHAR      | Ruta de fotografías       | Nullable                    |
| `ubicacion_id`  | UUID         | FK a Location             | NOT NULL, ON DELETE CASCADE |

**Valores permitidos para `estado`:** Bueno, Regular, Malo, Inexistente

---

### Entidad: `Manhole` (recamaras)

Representa una recámara de telecomunicaciones.

| Campo           | Tipo         | Descripción              | Restricciones               |
| --------------- | ------------ | ------------------------ | --------------------------- |
| `recamara_id`   | UUID         | Identificador único      | PK, Auto-generado           |
| `numero_serial` | VARCHAR      | Número de serie          | UNIQUE, NOT NULL, Indexed   |
| `largo`         | DECIMAL(5,2) | Largo en metros          | Nullable, > 0, Max: 999.99  |
| `ancho`         | DECIMAL(5,2) | Ancho en metros          | Nullable, > 0, Max: 999.99  |
| `diametro`      | DECIMAL(5,2) | Diámetro en metros       | Nullable, > 0, Max: 999.99  |
| `propiedad`     | VARCHAR      | Propietario              | NOT NULL                    |
| `zona`          | VARCHAR      | Zona de la recámara      | NOT NULL                    |
| `material`      | VARCHAR(50)  | Material de construcción | NOT NULL, Indexed           |
| `estado`        | VARCHAR(50)  | Estado físico            | NOT NULL, Indexed           |
| `ruta_fotos`    | VARCHAR      | Ruta de fotografías      | Nullable                    |
| `ubicacion_id`  | UUID         | FK a Location            | NOT NULL, ON DELETE CASCADE |

---

### Entidad: `Operator` (operadores)

Representa un operador de servicios de telecomunicaciones.

| Campo           | Tipo    | Descripción               | Restricciones     |
| --------------- | ------- | ------------------------- | ----------------- |
| `operador_id`   | UUID    | Identificador único       | PK, Auto-generado |
| `operador`      | VARCHAR | Nombre del operador       | NOT NULL          |
| `tipo_servicio` | VARCHAR | Tipo de servicio prestado | NOT NULL          |

---

### Entidad: `PoleSupport` (apoyos_poste)

Relación muchos a muchos entre Postes y Operadores.

| Campo               | Tipo    | Descripción          | Restricciones         |
| ------------------- | ------- | -------------------- | --------------------- |
| `operador_id`       | UUID    | FK a Operator        | PK, ON DELETE CASCADE |
| `poste_id`          | UUID    | FK a Pole            | PK, ON DELETE CASCADE |
| `apoyos`            | INTEGER | Cantidad de apoyos   | Default: 1            |
| `fecha_instalacion` | DATE    | Fecha de instalación | PK                    |

**Clave primaria compuesta:** `(operador_id, poste_id, fecha_instalacion)`

---

### Entidad: `ManholeSupport` (apoyos_recamara)

Relación muchos a muchos entre Recámaras y Operadores.

| Campo               | Tipo    | Descripción          | Restricciones         |
| ------------------- | ------- | -------------------- | --------------------- |
| `operador_id`       | UUID    | FK a Operator        | PK, ON DELETE CASCADE |
| `recamara_id`       | UUID    | FK a Manhole         | PK, ON DELETE CASCADE |
| `apoyos`            | INTEGER | Cantidad de apoyos   | Default: 1            |
| `fecha_instalacion` | DATE    | Fecha de instalación | PK                    |

**Clave primaria compuesta:** `(operador_id, recamara_id, fecha_instalacion)`

## Configuración

### Variables de Entorno

Crear un archivo `.env` en la raíz del proyecto con las siguientes variables:

```bash
# ===========================
# CONFIGURACION POSTGRESQL
# ===========================
# ===========================
# CONFIGURACION POSTGRESQL
# ===========================
DB_HOST=localhost # Nombre del contenedor o IP del servidor PostgreSQL
DB_PORT=5432 # puerto del servidor PostgreSQL
DB_USER=app_user # nombre del usuario de la base de datos
DB_PASSWORD=password_app_user # contraseña del usuario
DB_NAME=database_name # nombre de la base de datos

# ========================
# CONFIGURACION JWT
# ========================
JWKS_URI=http://localhost:3000/.well-known/jwks.json # URI del JWKS
JWT_ISSUER=user-auth-service # nombre del emisor
JWT_AUDIENCE=reports-service # nombre del consumidor

# ========================
# CONFIGURACION REDIS
# ========================
REDIS_HOST=localhost # Nombre del contenedor o IP del servidor Redis
REDIS_PORT=6379 # puerto del servidor Redis
REDIS_PASSWORD=password_redis # contraseña del servidor Redis
REDIS_DB=0 # numero de la base de datos

# =========================
# CONFIGURACION CORS
# =========================
ALLOWED_ORIGINS=http://localhost:3000 # Lista de origenes permitidos

# =========================
# CONFIGURACION RATE LIMITING
# =========================
RATE_LIMIT_TTL=60 # tiempo en segundos
RATE_LIMIT_MAX=10 # maximo de peticiones

# =====================
# ENTORNO
# =====================
NODE_ENV=development # development | production
PORT=4000 # puerto en el que se ejecutara el servicio
API_PREFIX=api/v1
```

### Descripción de Variables

| Variable          | Descripción                  | Requerida | Default       |
| ----------------- | ---------------------------- | --------- | ------------- |
| `NODE_ENV`        | Entorno de ejecución         | No        | `development` |
| `PORT`            | Puerto del servidor          | No        | `3034`        |
| `API_PREFIX`      | Prefijo de la API            | No        | `api/v1`      |
| `DB_HOST`         | Host de PostgreSQL           | Sí        | -             |
| `DB_PORT`         | Puerto de PostgreSQL         | No        | `5432`        |
| `DB_USER`         | Usuario de PostgreSQL        | Sí        | -             |
| `DB_PASSWORD`     | Contraseña de PostgreSQL     | Sí        | -             |
| `DB_NAME`         | Nombre de la base de datos   | Sí        | -             |
| `JWKS_URI`        | URI del endpoint JWKS        | Sí        | -             |
| `JWT_ISSUER`      | Emisor del token JWT         | Sí        | -             |
| `JWT_AUDIENCE`    | Audiencia del token JWT      | Sí        | -             |
| `REDIS_HOST`      | Host de Redis                | Sí        | -             |
| `REDIS_PORT`      | Puerto de Redis              | No        | `6379`        |
| `REDIS_PASSWORD`  | Contraseña de Redis          | Sí        | `''`          |
| `REDIS_DB`        | Base de datos de Redis       | Sí        | `0`           |
| `ALLOWED_ORIGINS` | Orígenes permitidos (CORS)   | Sí        | `''`          |
| `RATE_LIMIT_TTL`  | TTL para rate limiting (seg) | Sí        | -             |
| `RATE_LIMIT_MAX`  | Máx. peticiones por TTL      | Sí        | -             |

## Instalación

### Requisitos Previos

- Node.js >= 18.x
- PostgreSQL >= 14.x
- Redis >= 6.x
- npm >= 9.x

### Pasos de Instalación

1. **Clonar el repositorio:**

   ```bash
   git clone https://github.com/dffernandez11/reports-service.git
   cd reports-service
   ```

2. **Instalar dependencias:**

   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**

   ```bash
   cp .env.example .env
   # Editar .env con tus credenciales
   ```

4. **Configurar la base de datos:**

   - Crear la base de datos PostgreSQL
   - Ejecutar migraciones (si aplica)

5. **Iniciar el servicio:**

   ```bash
   # Desarrollo
   npm run start:dev

   # Producción
   npm run build
   npm run start:prod
   ```

## Uso

### Acceder a la Documentación Swagger

En modo desarrollo, la documentación interactiva está disponible en:

```
http://localhost:4000/api/v1/docs
```

### Ejemplo de Flujo Completo

1. **Generar reporte Excel de postes:**

   ```bash
   curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-excel?state=Bueno&zone=Norte"
   ```

   **Respuesta:**

   ```json
   {
     "downloadUrl": "http://localhost:4000/api/v1/reports/download/a1b2c3d4-5678-90ab-cdef-1234567890ab",
     "token": "a1b2c3d4-5678-90ab-cdef-1234567890ab",
     "expiresAt": "2026-01-27T06:00:00.000Z",
     "expiresIn": 3600,
     "fileName": "reporte-postes-2026-01-27.xlsx",
     "status": "ready",
     "fileSize": 45678
   }
   ```

2. **Descargar el archivo:**
   ```bash
   curl -X GET "http://localhost:4000/api/v1/reports/download/a1b2c3d4-5678-90ab-cdef-1234567890ab" \
        -o reporte-postes.xlsx
   ```

## Tecnologías

### Framework y Core

- **NestJS** v11.x - Framework Node.js progresivo
- **TypeScript** v5.x - Superset tipado de JavaScript
- **Node.js** v18+ - Runtime de JavaScript

### Base de Datos

- **PostgreSQL** v14+ - Base de datos relacional
- **TypeORM** v0.3.x - ORM para TypeScript/JavaScript
- **Redis** v6+ - Cache y almacenamiento de tokens

### Seguridad

- **Helmet** - Headers de seguridad HTTP
- **XSS** - Sanitización contra Cross-Site Scripting
- **Passport JWT** - Autenticación con JSON Web Tokens
- **Throttler** - Rate limiting

### Generación de Reportes

- **ExcelJS** - Generación de archivos Excel
- **ToKML** - Generación de archivos KML
- **Proj4** - Conversión de coordenadas geográficas

### Validación

- **class-validator** - Validación de DTOs
- **class-transformer** - Transformación de objetos
- **Joi** - Validación de variables de entorno

### Documentación

- **Swagger/OpenAPI** - Documentación interactiva de API

## Documentación de la API

Para documentación detallada de todos los endpoints, consultar:

📄 **[REPORTS_API_DOCUMENTATION.md](./REPORTS_API_DOCUMENTATION.md)**

Incluye:

- Especificación completa de endpoints
- Esquemas de peticiones y respuestas
- Validaciones y reglas de negocio
- Códigos de estado HTTP
- Ejemplos de uso con curl

## Licencia

UNLICENSED - Uso privado
