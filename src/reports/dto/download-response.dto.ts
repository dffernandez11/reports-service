import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO de respuesa para endpoints de generación de reportes
 * Contiene la URL temporal para descargar el archivo generado
 */
export class DownloadResponseDto {
  @ApiProperty({
    description: 'URL completa para descargar el archivo',
    example: 'https://api.example.com/reports/download/a1b2c3d4-5678-90ab-cdef-1234567890ab',
  })
  downloadUrl: string;

  @ApiProperty({
    description: 'Token único de descarga (UUID v4)',
    example: 'a1b2c3d4-5678-90ab-cdef-1234567890ab',
  })
  token: string;

  @ApiProperty({
    description: 'Fecha y hora de expiración del enlace (ISO 8601)',
    example: '2025-01-01T12:30:00.000Z',
  })
  expiresAt: string;

  @ApiProperty({
    description: 'Timepo hasta expiración en segundos',
    example: 7200,
  })
  expiresIn: number;

  @ApiProperty({
    description: 'Nombre del archivo que se decargará',
    example: 'reporte-postes-2025-01-01.xlsx',
  })
  fileName: string;

  @ApiProperty({
    description: 'Estado de l reporte',
    example: 'ready',
    enum: ['ready', 'processing', 'failed'],
  })
  status: 'ready' | 'processing' | 'failed';

  @ApiProperty({
    description: 'Tamaño del archivo en bytes (opcional)',
    example: 1024343,
    required: false,
  })
  fileSize?: number;
}
