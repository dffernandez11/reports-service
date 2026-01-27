import { Injectable, Logger } from '@nestjs/common';
import { ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

import { Pole } from '../entities/pole.entity';
import { Manhole } from '../entities/manhole.entity';
import { ExportReportDto } from '../dto/export-report.dto';
import { DatabaseQueryException } from 'src/common/exceptions/report.exception';
import { KmlPoint } from '../interfaces/kml-point.interface';
import { CoordinatesConverterService } from 'src/common/services/coordinates-converter.service';

/**
 * Repositorio centralizado para acceso a datos de infraestructura
 * Responsabilidad única: Consultas a la base de datos
 */
@Injectable()
export class InfrastructureDataRepository {
  private readonly logger = new Logger(InfrastructureDataRepository.name);

  constructor(
    @InjectRepository(Pole)
    private readonly poleRepository: Repository<Pole>,
    @InjectRepository(Manhole)
    private readonly manholeRepository: Repository<Manhole>,

    private readonly coordinatesConverter: CoordinatesConverterService,
  ) {}

  /**
   * Obtiene TODOS los postes con sus relaciones para generar reportes
   * Búsqueda con filtros opcionales
   * Retorna información desnormalizada sin UUIDs
   */
  async findAllPoles(filters: ExportReportDto = {}): Promise<Pole[]> {
    try {
      this.logger.debug(
        `Obteniendo registros de la tabla (Postes) con filtros: ${JSON.stringify(filters)}`,
      );

      const poles = this.poleRepository
        .createQueryBuilder('pole')
        .leftJoinAndSelect('pole.location', 'location')
        .leftJoinAndSelect('pole.supports', 'supports')
        .leftJoinAndSelect('supports.operator', 'operator')
        .select([
          // Poste
          'pole.serialNumber',
          'pole.height',
          'pole.load',
          'pole.ownership',
          'pole.material',
          'pole.state',
          // Ubicacion
          'location.address',
          'location.description',
          'location.zone',
          'location.easting',
          'location.northing',
          'location.utmZone',
          // Apoyos
          'supports.supportCount',
          'supports.installationDate',
          // Operador
          'operator.operatorName',
          'operator.serviceType',
        ]);

      // Aplicar filtros
      this.applyFilters(poles, filters, 'pole', 'location', 'operator');

      const results = await poles.getMany();
      this.logger.debug(`${results.length} datos encontrados`);

      return results;
    } catch (error) {
      this.logger.error(
        `Error al obtener los registros de la tabla (Postes): ${(error as Error).message}`,
      );
      throw new DatabaseQueryException('postes', 'findAllPoles', error as Error);
    }
  }

  /**
   * Obtiene TODAS las recámaras con sus relaciones para generar reportes
   * Búsqueda con filtros opcionales
   * Retorna información desnormalizada sin UUIDs
   */
  async findAllManholes(filters: ExportReportDto = {}): Promise<Manhole[]> {
    try {
      this.logger.debug(
        `Obteniendo registros de la tabla (Recamaras) con filtros: ${JSON.stringify(filters)}`,
      );

      const manholes = this.manholeRepository
        .createQueryBuilder('manhole')
        .leftJoinAndSelect('manhole.location', 'location')
        .leftJoinAndSelect('manhole.supports', 'supports')
        .leftJoinAndSelect('supports.operator', 'operator')
        .select([
          // Recamara
          'manhole.serialNumber',
          'manhole.length',
          'manhole.width',
          'manhole.diameter',
          'manhole.ownership',
          'manhole.manholeZone',
          'manhole.material',
          'manhole.state',
          // Ubicacion
          'location.address',
          'location.description',
          'location.zone',
          'location.easting',
          'location.northing',
          'location.utmZone',
          // Apoyos
          'supports.supportCount',
          'supports.installationDate',
          // Operador
          'operator.operatorName',
          'operator.serviceType',
        ]);

      this.applyFilters(manholes, filters, 'manhole', 'location', 'operator');

      const results = await manholes.getMany();
      this.logger.debug(`${results.length} datos encontrados`);

      return results;
    } catch (error) {
      this.logger.error(
        `Error al obtener los registros de la tabla (Recamaras): ${(error as Error).message}`,
      );
      throw new DatabaseQueryException('recamaras', 'findAllManholes', error as Error);
    }
  }

  /**
   * Obtiene postes con coordenadas convertidas a geográficas para KML
   * Convierte automáticamente UTM → lat/lon
   * Aplica filtros opcionales
   */
  async findPolesForKml(filters: ExportReportDto = {}): Promise<KmlPoint[]> {
    try {
      this.logger.debug(
        `(Postes) Obteniendo registros con coordenadas y filtros: ${JSON.stringify(filters)}`,
      );

      const qb = this.poleRepository
        .createQueryBuilder('pole')
        .innerJoinAndSelect('pole.location', 'location')
        .andWhere('location.easting IS NOT NULL')
        .andWhere('location.northing IS NOT NULL');

      // Si se filtra por operador, se necesita hacer join con apoyos
      if (filters.operator) {
        qb.leftJoinAndSelect('pole.supports', 'supports').leftJoinAndSelect(
          'supports.operator',
          'operator',
        );
      }

      // Aplicar filtros
      this.applyFilters(qb, filters, 'pole', 'location', 'operator');

      const poles = await qb.getMany();
      this.logger.debug(`${poles.length} datos encontrados, convirtiendo coordenadas...`);

      const results = poles.map((pole) => {
        const geographic = this.coordinatesConverter.convertUTMToGeographic({
          easting: pole.location.easting,
          northing: pole.location.northing,
          zone: pole.location.utmZone,
        });

        return {
          serialNumber: pole.serialNumber,
          description: `Altura: ${pole.height}m | Material: ${pole.material} | Estado: ${pole.state}`,
          latitude: geographic.latitude,
          longitude: geographic.longitude,
        };
      });

      // Filtrar coordenadas inválidas (0,0)
      const validResults = results.filter((r) => {
        this.coordinatesConverter.isValidGeographicCoordinate({
          latitude: r.latitude,
          longitude: r.longitude,
        });
      });

      this.logger.debug(`${validResults.length} datos con coordenadas válidas`);

      return validResults;
    } catch (error) {
      this.logger.error(
        `(Postes) Error al obtener los registros con coordenadas: ${(error as Error).message}`,
      );
      throw new DatabaseQueryException('postes', 'findPolesForKml', error as Error);
    }
  }

  /**
   * Obtiene recámaras con coordenadas convertidas a geográficas para KML
   * Convierte automáticamente UTM → lat/lon
   * Aplica filtros opcionales
   */
  async findManholesForKml(filters: ExportReportDto = {}): Promise<KmlPoint[]> {
    try {
      this.logger.debug(
        `(Recamaras) Obteniendo registros con coordenadas y filtros: ${JSON.stringify(filters)}`,
      );

      const qb = this.manholeRepository
        .createQueryBuilder('manhole')
        .innerJoinAndSelect('manhole.location', 'location')
        .andWhere('location.easting IS NOT NULL')
        .andWhere('location.northing IS NOT NULL');

      // Si se filtra por operador, se necesita hacer join con apoyos
      if (filters.operator) {
        qb.leftJoinAndSelect('manhole.supports', 'supports').leftJoinAndSelect(
          'supports.operator',
          'operator',
        );
      }

      // aplicar filtros
      this.applyFilters(qb, filters, 'manhole', 'location', 'operator');

      const manholes = await qb.getMany();
      this.logger.debug(`${manholes.length} datos encontrados, convirtiendo coordenadas...`);

      const results = manholes.map((manhole) => {
        const geographic = this.coordinatesConverter.convertUTMToGeographic({
          easting: manhole.location.easting,
          northing: manhole.location.northing,
          zone: manhole.location.utmZone,
        });

        return {
          serialNumber: manhole.serialNumber,
          description: `Zona: ${manhole.manholeZone} | Material: ${manhole.material} | Estado: ${manhole.state}`,
          latitude: geographic.latitude,
          longitude: geographic.longitude,
        };
      });

      // Filtrar coordenadas inválidas (0,0)
      const validResults = results.filter((r) => {
        this.coordinatesConverter.isValidGeographicCoordinate({
          latitude: r.latitude,
          longitude: r.longitude,
        });
      });

      this.logger.debug(`${validResults.length} datos con coordenadas válidas`);

      return validResults;
    } catch (error) {
      this.logger.error(
        `(Recamaras) Error al obtener los registros con coordenadas: ${(error as Error).message}`,
      );
      throw new DatabaseQueryException('recamaras', 'findManholesForKml', error as Error);
    }
  }

  /**
   * Aplica filtros opcionales a las consultas
   */
  private applyFilters<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    filters: ExportReportDto,
    entityAlias: string,
    locationAlias: string,
    operatorAlias: string,
  ): void {
    // Filtro por dirección
    if (filters.address) {
      qb.andWhere(`${locationAlias}.direccion = :address`, { address: filters.address });
    }

    // Filtro por estado
    if (filters.state) {
      qb.andWhere(`${entityAlias}.estado = :state`, { state: filters.state });
    }

    // Filtro por zona
    if (filters.zone) {
      qb.andWhere(`${locationAlias}.zona = :zone`, { zone: filters.zone });
    }

    // FIltro por operador
    if (filters.operator) {
      qb.andWhere(`${operatorAlias}.operador = :operator`, {
        operator: filters.operator,
      });
    }
  }
}
