import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Location } from './entities/location.entity';
import { Pole } from './entities/pole.entity';
import { Manhole } from './entities/manhole.entity';
import { PoleSupport } from './entities/pole-support.entity';
import { ManholeSupport } from './entities/manhole-support.entity';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { ManholeExcelGenerator } from './services/generators/manhole-excel-generator.service';
import { PoleExcelGenerator } from './services/generators/pole-excel-generator.service';
import { PoleKmlExportService } from './services/exports/pole-kml-export.service';
import { ManholeKmlExportService } from './services/exports/manhole-kml-export.service';
import { KmlGenerator } from './services/generators/kml-generator.service';
import { InfrastructureDataRepository } from './repositories/infrastructure-data.repository';
import { TempFileManagerService } from 'src/common/services/temp-file-manager.service';
import { CoordinatesConverterService } from 'src/common/services/coordinates-converter.service';

@Module({
  imports: [TypeOrmModule.forFeature([Location, Pole, Manhole, PoleSupport, ManholeSupport])],
  controllers: [ReportController],
  providers: [
    // Servicios principales
    ReportService,
    InfrastructureDataRepository,
    // Generadores
    PoleExcelGenerator,
    ManholeExcelGenerator,
    KmlGenerator,
    // Servicios de exportación
    PoleKmlExportService,
    ManholeKmlExportService,
    // Servicios comunes
    TempFileManagerService,
    CoordinatesConverterService,
  ],
  exports: [ReportService],
})
export class ReportModule {}
