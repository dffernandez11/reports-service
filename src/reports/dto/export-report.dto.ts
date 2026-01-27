import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum InfrastructureState {
  BUENO = 'Bueno',
  REGULAR = 'Regular',
  MALO = 'Malo',
  INEXISTENTE = 'Inexistente',
}

/**
 * DTO para los filtros de exportación de reportes
 * Todos los filtros son opcionales
 */
export class ExportReportDto {
  @ApiPropertyOptional({
    description: 'Filtrar por dirección',
    example: '',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado (Infraestructura)',
    enum: InfrastructureState,
  })
  @IsEnum(InfrastructureState)
  @IsOptional()
  state?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por zona geográfica',
    example: '',
  })
  @IsString()
  @IsOptional()
  zone?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por operador',
    example: '',
  })
  @IsString()
  @IsOptional()
  operator?: string;
}
