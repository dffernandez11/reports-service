# Reports Service - Documentación de API

## Información General

**Servicio:** Reports Service  
**Versión:** 1.0.0  
**Base URL:** `http://localhost:4000/api/v1`  
**Documentación Interactiva:** `http://localhost:4000/api/v1/docs` (solo desarrollo)

## Autenticación

> **Nota:** El módulo de autenticación está actualmente deshabilitado en el código (comentado en `app.module.ts`).

Cuando esté habilitado, el servicio utiliza **JWT (JSON Web Tokens)** con **JWKS (JSON Web Key Set)** para autenticación.

### Configuración JWT

- **Emisor (Issuer):** `user-auth-service`
- **Audiencia (Audience):** `reports-service`
- **JWKS URI:** Configurado en variable de entorno `JWKS_URI`

### Uso del Token

Para endpoints protegidos, incluir el token en el header `Authorization`:

```http
Authorization: Bearer <jwt_token>
```

## Rate Limiting

El servicio implementa rate limiting global y por endpoint:

### Configuración Global

- **TTL:** Configurable vía `RATE_LIMIT_TTL` (default: 60 segundos)
- **Límite:** Configurable vía `RATE_LIMIT_MAX` (default: 10 peticiones)

### Límites por Endpoint

- **Generación de reportes:** 5 peticiones por minuto
- **Descarga de archivos:** 10 peticiones por minuto

### Headers de Respuesta

```http
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 4
X-RateLimit-Reset: 1706342400
```

## Seguridad

### Protecciones Implementadas

1. **Helmet:** Headers de seguridad HTTP
2. **XSS Sanitization:** Limpieza automática de entradas
3. **CORS:** Orígenes permitidos configurables
4. **Validation Pipes:** Validación estricta de DTOs
5. **Rate Limiting:** Protección contra abuso

---

## Endpoints

### 1. Generar Reporte Excel de Postes

Genera un archivo Excel con información detallada de postes de telecomunicaciones.

**Endpoint:** `GET /api/v1/reports/poles/generate-excel`

**Rate Limit:** 5 peticiones/minuto

#### Parámetros de Consulta (Query Parameters)

Todos los parámetros son opcionales y permiten filtrar los datos:

| Parámetro  | Tipo   | Descripción                     | Ejemplo                                   |
| ---------- | ------ | ------------------------------- | ----------------------------------------- |
| `address`  | string | Filtrar por dirección exacta    | `Calle Principal 123`                     |
| `state`    | enum   | Estado de la infraestructura    | `Bueno`, `Regular`, `Malo`, `Inexistente` |
| `zone`     | string | Filtrar por zona geográfica     | `Norte`, `Sur`, `Centro`                  |
| `operator` | string | Filtrar por nombre del operador | `Claro`, `Movistar`                       |

#### Validaciones

- `address`: Debe ser una cadena de texto válida
- `state`: Solo acepta valores del enum `InfrastructureState`
- `zone`: Debe ser una cadena de texto válida
- `operator`: Debe ser una cadena de texto válida

#### Respuesta Exitosa (200 OK)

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

**Campos de Respuesta:**

| Campo         | Tipo   | Descripción                                         |
| ------------- | ------ | --------------------------------------------------- |
| `downloadUrl` | string | URL completa para descargar el archivo              |
| `token`       | string | Token UUID v4 único de descarga                     |
| `expiresAt`   | string | Fecha/hora de expiración (ISO 8601)                 |
| `expiresIn`   | number | Tiempo hasta expiración en segundos                 |
| `fileName`    | string | Nombre del archivo a descargar                      |
| `status`      | enum   | Estado del reporte: `ready`, `processing`, `failed` |
| `fileSize`    | number | Tamaño del archivo en bytes (opcional)              |

#### Respuestas de Error

**404 Not Found** - No se encontraron datos con los filtros aplicados

```json
{
  "statusCode": 404,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/poles/generate-excel",
  "method": "GET",
  "error": "Not Found",
  "message": "No se encontraron postes con los filtros especificados"
}
```

**500 Internal Server Error** - Error al generar el reporte

```json
{
  "statusCode": 500,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/poles/generate-excel",
  "method": "GET",
  "error": "Internal Server Error",
  "message": "Error al generar el reporte Excel"
}
```

#### Ejemplo de Uso

```bash
# Sin filtros (todos los postes)
curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-excel"

# Con filtros
curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-excel?state=Bueno&zone=Norte"

# Con múltiples filtros
curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-excel?state=Regular&zone=Centro&operator=Claro"
```

#### Contenido del Excel Generado

El archivo Excel incluye las siguientes columnas:

| Columna                | Descripción                                    |
| ---------------------- | ---------------------------------------------- |
| Número Serial          | Identificador único del poste                  |
| Altura (m)             | Altura del poste en metros                     |
| Carga                  | Carga soportada                                |
| Propiedad              | Propietario del poste                          |
| Material               | Material de construcción                       |
| Estado                 | Estado físico (Bueno/Regular/Malo/Inexistente) |
| Dirección              | Ubicación física                               |
| Descripción            | Descripción de la ubicación                    |
| Zona                   | Zona geográfica                                |
| Coordenada Este (UTM)  | Coordenada X en metros                         |
| Coordenada Norte (UTM) | Coordenada Y en metros                         |
| Zona UTM               | Zona UTM (ej: 18N)                             |
| Operador               | Nombre del operador (si aplica)                |
| Tipo de Servicio       | Tipo de servicio del operador                  |
| Apoyos                 | Cantidad de apoyos                             |
| Fecha de Instalación   | Fecha de instalación del apoyo                 |

---

### 2. Generar Reporte Excel de Recámaras

Genera un archivo Excel con información detallada de recámaras de telecomunicaciones.

**Endpoint:** `GET /api/v1/reports/manhole/generate-excel`

**Rate Limit:** 5 peticiones/minuto

#### Parámetros de Consulta (Query Parameters)

Idénticos a los del endpoint de postes:

| Parámetro  | Tipo   | Descripción                     | Ejemplo                                   |
| ---------- | ------ | ------------------------------- | ----------------------------------------- |
| `address`  | string | Filtrar por dirección exacta    | `Avenida Central 456`                     |
| `state`    | enum   | Estado de la infraestructura    | `Bueno`, `Regular`, `Malo`, `Inexistente` |
| `zone`     | string | Filtrar por zona geográfica     | `Este`, `Oeste`                           |
| `operator` | string | Filtrar por nombre del operador | `Tigo`, `Claro`                           |

#### Respuesta Exitosa (200 OK)

```json
{
  "downloadUrl": "http://localhost:4000/api/v1/reports/download/b2c3d4e5-6789-01bc-defg-234567890abc",
  "token": "b2c3d4e5-6789-01bc-defg-234567890abc",
  "expiresAt": "2026-01-27T06:00:00.000Z",
  "expiresIn": 3600,
  "fileName": "reporte-recamaras-2026-01-27.xlsx",
  "status": "ready",
  "fileSize": 38456
}
```

#### Respuestas de Error

Idénticas a las del endpoint de postes.

#### Ejemplo de Uso

```bash
# Sin filtros
curl -X GET "http://localhost:4000/api/v1/reports/manhole/generate-excel"

# Con filtros
curl -X GET "http://localhost:4000/api/v1/reports/manhole/generate-excel?state=Bueno&operator=Movistar"
```

#### Contenido del Excel Generado

El archivo Excel incluye las siguientes columnas:

| Columna                | Descripción                        |
| ---------------------- | ---------------------------------- |
| Número Serial          | Identificador único de la recámara |
| Largo (m)              | Largo en metros (opcional)         |
| Ancho (m)              | Ancho en metros (opcional)         |
| Diámetro (m)           | Diámetro en metros (opcional)      |
| Propiedad              | Propietario de la recámara         |
| Zona Recámara          | Zona específica de la recámara     |
| Material               | Material de construcción           |
| Estado                 | Estado físico                      |
| Dirección              | Ubicación física                   |
| Descripción            | Descripción de la ubicación        |
| Zona                   | Zona geográfica                    |
| Coordenada Este (UTM)  | Coordenada X en metros             |
| Coordenada Norte (UTM) | Coordenada Y en metros             |
| Zona UTM               | Zona UTM                           |
| Operador               | Nombre del operador (si aplica)    |
| Tipo de Servicio       | Tipo de servicio del operador      |
| Apoyos                 | Cantidad de apoyos                 |
| Fecha de Instalación   | Fecha de instalación del apoyo     |

---

### 3. Exportar Coordenadas de Postes en KML

Genera un archivo KML con las coordenadas geográficas de postes para visualización en Google Earth.

**Endpoint:** `GET /api/v1/reports/poles/generate-kml`

**Rate Limit:** 5 peticiones/minuto

#### Parámetros de Consulta (Query Parameters)

Idénticos a los endpoints de Excel:

| Parámetro  | Tipo   | Descripción                  |
| ---------- | ------ | ---------------------------- |
| `address`  | string | Filtrar por dirección        |
| `state`    | enum   | Estado de la infraestructura |
| `zone`     | string | Filtrar por zona geográfica  |
| `operator` | string | Filtrar por operador         |

#### Conversión de Coordenadas

El servicio convierte automáticamente las coordenadas UTM almacenadas en la base de datos a coordenadas geográficas (WGS84) usando la librería `proj4`:

- **Entrada:** Coordenadas UTM (Este, Norte, Zona)
- **Salida:** Coordenadas geográficas (Latitud, Longitud)
- **Precisión:** 6 decimales (~10cm)

#### Respuesta Exitosa (200 OK)

```json
{
  "downloadUrl": "http://localhost:4000/reports/download/c3d4e5f6-7890-12cd-efgh-345678901bcd",
  "token": "c3d4e5f6-7890-12cd-efgh-345678901bcd",
  "expiresAt": "2026-01-27T06:00:00.000Z",
  "expiresIn": 3600,
  "fileName": "postes-coordenadas-2026-01-27.kml",
  "status": "ready",
  "fileSize": 12345
}
```

#### Respuestas de Error

**404 Not Found** - No se encontraron postes con coordenadas válidas

```json
{
  "statusCode": 404,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/poles/generate-kml",
  "method": "GET",
  "error": "Not Found",
  "message": "No se encontraron postes con coordenadas válidas"
}
```

#### Ejemplo de Uso

```bash
# Exportar todos los postes
curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-kml"

# Exportar postes de una zona específica
curl -X GET "http://localhost:4000/api/v1/reports/poles/generate-kml?zone=Norte"
```

#### Estructura del KML Generado

```xml
<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Postes - Coordenadas</name>
    <Placemark>
      <name>POSTE-001</name>
      <description>Altura: 12.5m | Material: Concreto | Estado: Bueno</description>
      <Point>
        <coordinates>-89.123456,13.654321,0</coordinates>
      </Point>
    </Placemark>
    <!-- Más placemarks... -->
  </Document>
</kml>
```

---

### 4. Exportar Coordenadas de Recámaras en KML

Genera un archivo KML con las coordenadas geográficas de recámaras.

**Endpoint:** `GET /api/v1/reports/manholes/generate-kml`

**Rate Limit:** 5 peticiones/minuto

#### Parámetros de Consulta (Query Parameters)

Idénticos a los demás endpoints.

#### Respuesta Exitosa (200 OK)

```json
{
  "downloadUrl": "http://localhost:4000/reports/download/d4e5f6g7-8901-23de-fghi-456789012cde",
  "token": "d4e5f6g7-8901-23de-fghi-456789012cde",
  "expiresAt": "2026-01-27T06:00:00.000Z",
  "expiresIn": 3600,
  "fileName": "recamaras-coordenadas-2026-01-27.kml",
  "status": "ready",
  "fileSize": 9876
}
```

#### Ejemplo de Uso

```bash
# Exportar todas las recámaras
curl -X GET "http://localhost:4000/api/v1/reports/manholes/generate-kml"

# Exportar recámaras en buen estado
curl -X GET "http://localhost:4000/api/v1/reports/manholes/generate-kml?state=Bueno"
```

---

### 5. Descargar Archivo mediante Token

Descarga el archivo generado usando el token temporal proporcionado.

**Endpoint:** `GET /api/v1/reports/download/:token`

**Rate Limit:** 10 peticiones/minuto

#### Parámetros de Ruta (Path Parameters)

| Parámetro | Tipo    | Descripción                                      | Ejemplo                                |
| --------- | ------- | ------------------------------------------------ | -------------------------------------- |
| `token`   | UUID v4 | Token de descarga obtenido al generar el reporte | `a1b2c3d4-5678-90ab-cdef-1234567890ab` |

#### Características del Token

- **Formato:** UUID v4
- **Validez:** 1 hora desde su generación
- **Reutilizable:** El mismo token puede usarse múltiples veces antes de expirar
- **Almacenamiento:** Redis con TTL automático

#### Respuesta Exitosa (200 OK)

**Headers de Respuesta:**

```http
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="reporte-postes-2026-01-27.xlsx"
Content-Length: 45678
X-File-Token: a1b2c3d4-5678-90ab-cdef-1234567890ab
X-File-Expires: 2026-01-27T06:00:00.000Z
```

**Body:** Stream binario del archivo

#### Respuestas de Error

**404 Not Found** - Token inválido o archivo no encontrado

```json
{
  "statusCode": 404,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/download/invalid-token",
  "method": "GET",
  "error": "Not Found",
  "message": "Token inválido o archivo no disponible"
}
```

**410 Gone** - El enlace de descarga ha expirado

```json
{
  "statusCode": 410,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/download/expired-token",
  "method": "GET",
  "error": "Gone",
  "message": "El enlace de descarga ha expirado. Por favor, genere un nuevo reporte"
}
```

**500 Internal Server Error** - Error al procesar la descarga

```json
{
  "statusCode": 500,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/download/token",
  "method": "GET",
  "error": "Internal Server Error",
  "message": "Error al procesar la descarga"
}
```

#### Ejemplo de Uso

```bash
# Descargar archivo
curl -X GET "http://localhost:4000/api/v1/reports/download/a1b2c3d4-5678-90ab-cdef-1234567890ab" \
     -o reporte.xlsx

# Ver headers de respuesta
curl -I "http://localhost:4000/api/v1/reports/download/a1b2c3d4-5678-90ab-cdef-1234567890ab"
```

---

## DTOs (Data Transfer Objects)

### ExportReportDto

DTO para filtros de exportación de reportes. Todos los campos son opcionales.

```typescript
class ExportReportDto {
  address?: string; // Filtrar por dirección
  state?: string; // Filtrar por estado (enum)
  zone?: string; // Filtrar por zona geográfica
  operator?: string; // Filtrar por operador
}
```

**Validaciones:**

| Campo      | Validador                      | Descripción                                     |
| ---------- | ------------------------------ | ----------------------------------------------- |
| `address`  | `@IsString()`                  | Debe ser una cadena de texto                    |
| `state`    | `@IsEnum(InfrastructureState)` | Solo valores: Bueno, Regular, Malo, Inexistente |
| `zone`     | `@IsString()`                  | Debe ser una cadena de texto                    |
| `operator` | `@IsString()`                  | Debe ser una cadena de texto                    |

**Enum InfrastructureState:**

```typescript
enum InfrastructureState {
  BUENO = 'Bueno',
  REGULAR = 'Regular',
  MALO = 'Malo',
  INEXISTENTE = 'Inexistente',
}
```

### DownloadResponseDto

DTO de respuesta para endpoints de generación de reportes.

```typescript
class DownloadResponseDto {
  downloadUrl: string; // URL completa para descargar
  token: string; // Token UUID v4
  expiresAt: string; // Fecha de expiración (ISO 8601)
  expiresIn: number; // Segundos hasta expiración
  fileName: string; // Nombre del archivo
  status: 'ready' | 'processing' | 'failed';
  fileSize?: number; // Tamaño en bytes (opcional)
}
```

---

## Manejo de Errores

### Estructura de Respuesta de Error

Todos los errores siguen el siguiente formato estandarizado:

```json
{
  "statusCode": 500,
  "timestamp": "2026-01-27T05:00:00.000Z",
  "path": "/api/v1/reports/poles/generate-excel",
  "method": "GET",
  "error": "Internal Server Error",
  "message": "Descripción detallada del error"
}
```

### Códigos de Estado HTTP

| Código | Descripción           | Cuándo Ocurre                     |
| ------ | --------------------- | --------------------------------- |
| 200    | OK                    | Operación exitosa                 |
| 400    | Bad Request           | Parámetros inválidos o faltantes  |
| 404    | Not Found             | Recurso no encontrado o sin datos |
| 410    | Gone                  | Token expirado                    |
| 429    | Too Many Requests     | Límite de rate limiting excedido  |
| 500    | Internal Server Error | Error interno del servidor        |

### Excepciones Personalizadas

#### DatabaseQueryException

Lanzada cuando ocurre un error en consultas a la base de datos.

```typescript
throw new DatabaseQueryException('postes', 'findAllPoles', error);
```

**Respuesta:**

```json
{
  "statusCode": 500,
  "error": "Database Query Error",
  "message": "Error al consultar la tabla postes en el método findAllPoles"
}
```

---

## Consideraciones de Seguridad

### 1. Sanitización XSS

Todos los inputs (body, query, params) son sanitizados automáticamente mediante el middleware `sanitizeMiddleware`:

- Elimina todas las etiquetas HTML
- Remueve scripts y contenido peligroso
- Aplica whitelist vacía (no permite HTML)

### 2. Validación de DTOs

- **Whitelist:** Solo propiedades definidas en DTOs son aceptadas
- **Transform:** Conversión automática de tipos
- **ForbidNonWhitelisted:** Rechaza propiedades no permitidas

### 3. Headers de Seguridad (Helmet)

En producción, se aplican los siguientes headers:

```http
Content-Security-Policy: default-src 'self'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

### 4. CORS

Solo orígenes configurados en `ALLOWED_ORIGINS` pueden acceder a la API.

### 5. Gestión de Archivos Temporales

- **TTL:** 1 hora por defecto
- **Cleanup automático:** Los archivos se eliminan al expirar
- **Almacenamiento en Redis:** Metadata de tokens
- **Validación de expiración:** Antes de cada descarga

---

## Flujo de Generación de Reportes

```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant Repository
    participant Generator
    participant TempFileManager
    participant Redis
    participant DB

    Client->>Controller: GET /reports/poles/generate-excel?state=Bueno
    Controller->>Service: generatePoleExcelReport(filters)
    Service->>Repository: findAllPoles(filters)
    Repository->>DB: SELECT con filtros
    DB-->>Repository: Datos de postes
    Repository-->>Service: Entidades Pole[]
    Service->>Generator: generateFromEntities(poles)
    Generator-->>Service: filePath
    Service-->>Controller: filePath
    Controller->>TempFileManager: registerTempFileWithToken(filePath)
    TempFileManager->>Redis: SET token metadata (TTL: 1h)
    Redis-->>TempFileManager: OK
    TempFileManager-->>Controller: {token, expiresAt, fileSize}
    Controller-->>Client: DownloadResponseDto

    Note over Client,Redis: Cliente usa el token para descargar

    Client->>Controller: GET /reports/download/:token
    Controller->>TempFileManager: validateAndGetFile(token)
    TempFileManager->>Redis: GET token metadata
    Redis-->>TempFileManager: {path, fileName, contentType}
    TempFileManager-->>Controller: TempFile
    Controller-->>Client: StreamableFile (archivo)
```

---

## Ejemplos de Uso Completos

### Ejemplo 1: Generar y Descargar Reporte de Postes

```bash
#!/bin/bash

# 1. Generar reporte con filtros
RESPONSE=$(curl -s -X GET \
  "http://localhost:4000/api/v1/reports/poles/generate-excel?state=Bueno&zone=Norte")

# 2. Extraer token de la respuesta
TOKEN=$(echo $RESPONSE | jq -r '.token')
FILENAME=$(echo $RESPONSE | jq -r '.fileName')

echo "Token generado: $TOKEN"
echo "Archivo: $FILENAME"

# 3. Descargar archivo
curl -X GET \
  "http://localhost:4000/api/v1/reports/download/$TOKEN" \
  -o "$FILENAME"

echo "Descarga completada: $FILENAME"
```

### Ejemplo 2: Exportar Coordenadas KML de Recámaras

```bash
#!/bin/bash

# Generar KML de recámaras en buen estado
RESPONSE=$(curl -s -X GET \
  "http://localhost:4000/api/v1/reports/manholes/generate-kml?state=Bueno")

# Descargar archivo KML
TOKEN=$(echo $RESPONSE | jq -r '.token')
curl -X GET \
  "http://localhost:4000/api/v1/reports/download/$TOKEN" \
  -o "recamaras.kml"

# Abrir en Google Earth (macOS)
open -a "Google Earth Pro" recamaras.kml
```

### Ejemplo 3: Verificar Estado del Token

```bash
#!/bin/bash

TOKEN="a1b2c3d4-5678-90ab-cdef-1234567890ab"

# Obtener headers sin descargar
curl -I "http://localhost:4000/api/v1/reports/download/$TOKEN"

# Verificar expiración
EXPIRES=$(curl -I "http://localhost:4000/api/v1/reports/download/$TOKEN" 2>/dev/null \
  | grep -i "X-File-Expires" \
  | cut -d' ' -f2-)

echo "El token expira: $EXPIRES"
```

---

## Notas Adicionales

### Rendimiento

- **Generación asíncrona:** Los reportes se generan de forma síncrona actualmente. Para grandes volúmenes de datos, considerar implementar generación asíncrona con colas.
- **Paginación:** No implementada. Todos los datos se exportan en un solo archivo.
- **Cache:** No implementado. Cada petición genera un nuevo archivo.

### Límites

- **Tamaño máximo de archivo:** No hay límite definido
- **Cantidad de registros:** Sin límite (depende de la memoria disponible)
- **Tiempo de generación:** Sin timeout específico

### Mejoras Futuras

- [ ] Implementar generación asíncrona con colas (RabbitMQ/Bull)
- [ ] Agregar paginación para grandes volúmenes
- [ ] Implementar cache de reportes frecuentes
- [ ] Agregar compresión de archivos (ZIP)
- [ ] Soporte para más formatos (CSV, PDF)
- [ ] Webhooks para notificar cuando el reporte esté listo
- [ ] Dashboard de estadísticas de reportes generados

---

## Soporte

Para reportar problemas o solicitar nuevas funcionalidades, contactar al equipo de desarrollo.
