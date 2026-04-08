import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  AnomaliesQueryDto,
  BuildingAlertsQueryDto,
  CreateMeasurementBatchDto,
  CreateMeasurementDto,
  CreateSensorDto,
  HeatmapQueryDto,
  MeasurementsQueryDto,
  RoomDailyQueryDto,
  SensorAlertsQueryDto,
} from './smartsense.dto';
import { SmartSenseService } from './smartsense.service';

@Controller()
export class SmartSenseController {
  constructor(private readonly smartSenseService: SmartSenseService) {}

  @Get('dashboard')
  getDashboard(@Query('building') building?: string) {
    return this.smartSenseService.getDashboard(building);
  }

  @Get('sensors')
  listSensors() {
    return this.smartSenseService.listSensors();
  }

  @Get('buildings/:id/sensors')
  listBuildingSensors(@Param('id') buildingId: string) {
    return this.smartSenseService.listBuildingSensors(buildingId);
  }

  @Post('sensors')
  createSensor(@Body() dto: CreateSensorDto) {
    return this.smartSenseService.createSensor(dto);
  }

  @Post('measurements')
  createMeasurement(@Body() dto: CreateMeasurementDto) {
    return this.smartSenseService.createMeasurement(dto);
  }

  @Post('measurements/batch')
  createMeasurementBatch(@Body() dto: CreateMeasurementBatchDto) {
    return this.smartSenseService.createMeasurementBatch(dto);
  }

  @Get('sensors/:id/measurements')
  getSensorMeasurements(
    @Param('id') sensorId: string,
    @Query() query: MeasurementsQueryDto,
  ) {
    return this.smartSenseService.getSensorMeasurements(sensorId, query);
  }

  @Get('sensors/:id/current')
  getSensorCurrent(@Param('id') sensorId: string) {
    return this.smartSenseService.getSensorCurrent(sensorId);
  }

  @Get('rooms/:id/daily')
  getRoomDaily(@Param('id') roomId: string, @Query() query: RoomDailyQueryDto) {
    return this.smartSenseService.getRoomDaily(roomId, query);
  }

  @Get('sensors/:id/alerts')
  getSensorAlerts(
    @Param('id') sensorId: string,
    @Query() query: SensorAlertsQueryDto,
  ) {
    return this.smartSenseService.getSensorAlerts(sensorId, query);
  }

  @Get('buildings/:id/alerts')
  getBuildingAlerts(
    @Param('id') buildingId: string,
    @Query() query: BuildingAlertsQueryDto,
  ) {
    return this.smartSenseService.getBuildingAlerts(buildingId, query);
  }

  @Get('analytics/heatmap')
  getHeatmap(@Query() query: HeatmapQueryDto) {
    return this.smartSenseService.getHeatmap(query);
  }

  @Get('analytics/anomalies')
  getAnomalies(@Query() query: AnomaliesQueryDto) {
    return this.smartSenseService.getAnomalies(query);
  }
}
