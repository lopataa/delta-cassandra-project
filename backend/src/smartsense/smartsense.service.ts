import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { createDemoState } from './smartsense.demo-data';
import {
  AlertSeverity,
  DailyAggregateRecord,
  MeasurementRecord,
  SensorMetadata,
  SensorStatus,
  SensorThresholds,
  SensorType,
  SmartSenseState,
} from './smartsense.types';

@Injectable()
export class SmartSenseService {
  private readonly state: SmartSenseState = createDemoState();
  private alertSequence = this.state.alerts.length + 1;

  getApiOverview() {
    const defaultBuilding = this.state.buildings[0];
    const defaultSensor = this.getDefaultSensor(defaultBuilding?.id);

    return {
      name: 'SmartSense API',
      description:
        'Query-oriented IoT monitoring backend shaped around Cassandra access patterns Q1-Q6.',
      keyspace: 'smartsense',
      defaultBuildingId: defaultBuilding?.id ?? null,
      defaultSensorId: defaultSensor?.sensorId ?? null,
      buildings: this.state.buildings.map((building) => ({
        ...building,
        rooms: this.state.rooms.filter(
          (room) => room.buildingId === building.id,
        ).length,
        sensors: this.state.sensors.filter(
          (sensor) => sensor.buildingId === building.id,
        ).length,
      })),
      metrics: this.getDashboardSnapshot(defaultBuilding?.id),
      queryCoverage: {
        Q1: 'GET /api/sensors/:id/measurements',
        Q2: 'GET /api/rooms/:id/daily',
        Q3: 'GET /api/buildings/:id/sensors + /api/sensors/:id/current',
        Q4: 'GET /api/sensors/:id/alerts',
        Q5: 'GET /api/sensors',
        Q6: 'GET /api/buildings/:id/alerts',
      },
    };
  }

  getDashboard(buildingId?: string) {
    const effectiveBuildingId = buildingId ?? this.state.buildings[0]?.id;
    const defaultSensor = this.getDefaultSensor(effectiveBuildingId);

    if (!effectiveBuildingId || !defaultSensor) {
      throw new NotFoundException('No building or sensor data available.');
    }

    return {
      generatedAt: new Date().toISOString(),
      metrics: this.getDashboardSnapshot(effectiveBuildingId),
      sensors: this.listBuildingSensors(effectiveBuildingId),
      heatmap: this.getHeatmap({
        building: effectiveBuildingId,
        day: new Date().toISOString().slice(0, 10),
        type: 'temperature',
      }),
      anomalies: this.getAnomalies({
        building: effectiveBuildingId,
        hours: 24,
      }),
      alerts: this.getBuildingAlerts(effectiveBuildingId, { days: 7 }),
      featuredSensor: {
        metadata: defaultSensor,
        current: this.getSensorCurrent(defaultSensor.sensorId),
        measurements: this.getSensorMeasurements(defaultSensor.sensorId, {
          limit: 12,
        }),
        alerts: this.getSensorAlerts(defaultSensor.sensorId, {}),
      },
    };
  }

  listSensors() {
    return {
      total: this.state.sensors.length,
      items: this.state.sensors.map((sensor) => this.enrichSensor(sensor)),
    };
  }

  listBuildingSensors(buildingId: string) {
    this.ensureBuilding(buildingId);

    const items = this.state.sensors
      .filter((sensor) => sensor.buildingId === buildingId)
      .map((sensor) => this.enrichSensor(sensor));

    return {
      buildingId,
      total: items.length,
      items,
    };
  }

  createSensor(dto: CreateSensorDto) {
    const sensorId = `sensor-${dto.sensorType}-${dto.roomId}-${this.state.sensors.length + 1}`;
    const building = this.state.buildings.find(
      (item) => item.id === dto.buildingId,
    );
    const room = this.state.rooms.find((item) => item.id === dto.roomId);

    if (!building) {
      this.state.buildings.push({
        id: dto.buildingId,
        name: dto.buildingName ?? dto.buildingId,
        code: dto.buildingId.toUpperCase(),
        description: 'Registered from API payload.',
      });
    }

    if (!room) {
      this.state.rooms.push({
        id: dto.roomId,
        buildingId: dto.buildingId,
        name: dto.roomName ?? dto.roomId,
        floor: 'Unknown',
        zone: 'Unassigned',
      });
    }

    const createdSensor: SensorMetadata = {
      buildingId: dto.buildingId,
      buildingName:
        this.state.buildings.find((item) => item.id === dto.buildingId)?.name ??
        dto.buildingName ??
        dto.buildingId,
      roomId: dto.roomId,
      roomName:
        this.state.rooms.find((item) => item.id === dto.roomId)?.name ??
        dto.roomName ??
        dto.roomId,
      sensorId,
      sensorType: dto.sensorType,
      unit: dto.unit,
      description: dto.description,
      installedAt: new Date().toISOString(),
      active: dto.active ?? true,
      thresholds: {
        warning: dto.warningThreshold,
        critical: dto.criticalThreshold,
      },
    };

    this.state.sensors.push(createdSensor);

    return this.enrichSensor(createdSensor);
  }

  createMeasurement(dto: CreateMeasurementDto) {
    return this.createMeasurementInternal(dto);
  }

  createMeasurementBatch(dto: CreateMeasurementBatchDto) {
    const inserted = dto.measurements.map((measurement) =>
      this.createMeasurementInternal(measurement),
    );

    return {
      insertedCount: inserted.length,
      items: inserted,
    };
  }

  getSensorMeasurements(sensorId: string, query: MeasurementsQueryDto) {
    this.ensureSensor(sensorId);
    const from = this.parseDate(query.from);
    const to = this.parseDate(query.to);
    const limit = query.limit ?? 24;

    const items = this.state.measurements
      .filter((measurement) => measurement.sensorId === sensorId)
      .filter((measurement) =>
        this.isWithinRange(measurement.recordedAt, from, to),
      )
      .sort((left, right) => right.recordedAt.localeCompare(left.recordedAt))
      .slice(0, limit);

    return {
      sensorId,
      total: items.length,
      items,
    };
  }

  getSensorCurrent(sensorId: string) {
    this.ensureSensor(sensorId);
    const sensor = this.getSensor(sensorId);
    const current = this.state.currentStates.find(
      (item) => item.sensorId === sensorId,
    );

    if (!current) {
      throw new NotFoundException(
        `No current state found for sensor ${sensorId}`,
      );
    }

    return {
      sensor: this.enrichSensor(sensor),
      current,
    };
  }

  getRoomDaily(roomId: string, query: RoomDailyQueryDto) {
    this.ensureRoom(roomId);
    const day = query.date ?? new Date().toISOString().slice(0, 10);
    const items = this.buildDailyAggregates(roomId, day, query.type);

    return {
      roomId,
      day,
      aggregates: items,
    };
  }

  getSensorAlerts(sensorId: string, query: SensorAlertsQueryDto) {
    this.ensureSensor(sensorId);
    const from = this.parseDate(query.from);
    const to = this.parseDate(query.to);
    const items = this.state.alerts
      .filter((alert) => alert.sensorId === sensorId)
      .filter((alert) => this.isWithinRange(alert.createdAt, from, to))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

    return {
      sensorId,
      total: items.length,
      items,
    };
  }

  getBuildingAlerts(buildingId: string, query: BuildingAlertsQueryDto) {
    this.ensureBuilding(buildingId);
    const days = query.days ?? 7;
    const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const items = this.state.alerts
      .filter((alert) => alert.buildingId === buildingId)
      .filter((alert) => new Date(alert.createdAt).getTime() >= from.getTime())
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

    return {
      buildingId,
      days,
      total: items.length,
      items,
    };
  }

  getHeatmap(query: HeatmapQueryDto) {
    const buildingId = query.building ?? this.state.buildings[0]?.id;
    const day = query.day ?? new Date().toISOString().slice(0, 10);
    const type = query.type ?? 'temperature';

    if (!buildingId) {
      throw new NotFoundException('No building data available.');
    }

    this.ensureBuilding(buildingId);

    const rooms = this.state.rooms
      .filter((room) => room.buildingId === buildingId)
      .map((room) => {
        const aggregate = this.buildDailyAggregates(room.id, day, type)[0];
        const avgValue = aggregate?.avgValue ?? 0;

        return {
          roomId: room.id,
          roomName: room.name,
          floor: room.floor,
          zone: room.zone,
          avgValue,
          intensity: this.classifyHeatmapIntensity(type, avgValue),
        };
      });

    return {
      buildingId,
      day,
      type,
      rooms,
    };
  }

  getAnomalies(query: AnomaliesQueryDto) {
    const buildingId = query.building ?? this.state.buildings[0]?.id;
    const hours = query.hours ?? 24;

    if (!buildingId) {
      throw new NotFoundException('No building data available.');
    }

    this.ensureBuilding(buildingId);

    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    const anomalies = this.state.sensors
      .filter((sensor) => sensor.buildingId === buildingId)
      .map((sensor) => {
        const measurements = this.state.measurements
          .filter((measurement) => measurement.sensorId === sensor.sensorId)
          .filter((measurement) => new Date(measurement.recordedAt) >= cutoff)
          .sort((left, right) =>
            right.recordedAt.localeCompare(left.recordedAt),
          );

        if (measurements.length === 0) {
          return null;
        }

        const current = measurements[0];
        const average =
          measurements.reduce(
            (sum, measurement) => sum + measurement.value,
            0,
          ) / measurements.length;
        const delta = Number((current.value - average).toFixed(2));
        const alertCount = this.state.alerts.filter(
          (alert) =>
            alert.sensorId === sensor.sensorId &&
            new Date(alert.createdAt) >= cutoff,
        ).length;

        if (
          current.status === 'normal' &&
          Math.abs(delta) < sensor.thresholds.warning * 0.08
        ) {
          return null;
        }

        return {
          sensorId: sensor.sensorId,
          roomId: sensor.roomId,
          roomName: sensor.roomName,
          sensorType: sensor.sensorType,
          status: current.status,
          latestValue: current.value,
          averageValue: Number(average.toFixed(2)),
          delta,
          alertCount,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort(
        (left, right) =>
          this.severityWeight(right.status) - this.severityWeight(left.status),
      );

    return {
      buildingId,
      hours,
      summary: {
        total: anomalies.length,
        critical: anomalies.filter((item) => item.status === 'critical').length,
        warning: anomalies.filter((item) => item.status === 'warning').length,
      },
      items: anomalies,
    };
  }

  private createMeasurementInternal(dto: CreateMeasurementDto) {
    const sensor = this.getSensor(dto.sensorId);
    const recordedAt = dto.recordedAt ? new Date(dto.recordedAt) : new Date();

    if (Number.isNaN(recordedAt.getTime())) {
      throw new BadRequestException('Invalid recordedAt value.');
    }

    const status =
      dto.status ??
      this.classifyStatus(sensor.sensorType, dto.value, sensor.thresholds);
    const measurement: MeasurementRecord = {
      sensorId: sensor.sensorId,
      bucket: recordedAt.toISOString().slice(0, 10),
      recordedAt: recordedAt.toISOString(),
      value: dto.value,
      status,
    };

    this.state.measurements.push(measurement);
    this.upsertCurrentState(sensor.buildingId, measurement);

    if (status === 'warning' || status === 'critical') {
      this.state.alerts.unshift({
        sensorId: sensor.sensorId,
        buildingId: sensor.buildingId,
        alertId: `alert-${this.alertSequence++}`,
        createdAt: measurement.recordedAt,
        severity: status,
        message: `${sensor.sensorType.toUpperCase()} threshold breach at ${dto.value}${sensor.unit}`,
        value: dto.value,
        threshold:
          status === 'critical'
            ? sensor.thresholds.critical
            : sensor.thresholds.warning,
        resolvedAt: null,
      });
    } else {
      const unresolved = this.state.alerts.find(
        (alert) =>
          alert.sensorId === sensor.sensorId && alert.resolvedAt === null,
      );

      if (unresolved) {
        unresolved.resolvedAt = measurement.recordedAt;
      }
    }

    return {
      measurement,
      current: this.getSensorCurrent(sensor.sensorId).current,
    };
  }

  private enrichSensor(sensor: SensorMetadata) {
    const current = this.state.currentStates.find(
      (item) => item.sensorId === sensor.sensorId,
    );

    return {
      ...sensor,
      current,
    };
  }

  private buildDailyAggregates(roomId: string, day: string, type?: SensorType) {
    const sensors = this.state.sensors.filter(
      (sensor) =>
        sensor.roomId === roomId && (!type || sensor.sensorType === type),
    );
    const grouped = new Map<SensorType, number[]>();

    for (const sensor of sensors) {
      const values = this.state.measurements
        .filter((measurement) => measurement.sensorId === sensor.sensorId)
        .filter((measurement) => measurement.recordedAt.startsWith(day))
        .map((measurement) => measurement.value);

      if (!values.length) {
        continue;
      }

      const existing = grouped.get(sensor.sensorType) ?? [];
      grouped.set(sensor.sensorType, [...existing, ...values]);
    }

    return Array.from(grouped.entries()).map(([sensorType, values]) =>
      this.createDailyAggregate(roomId, day, sensorType, values),
    );
  }

  private createDailyAggregate(
    roomId: string,
    day: string,
    sensorType: SensorType,
    values: number[],
  ): DailyAggregateRecord {
    const avgValue =
      values.reduce((sum, value) => sum + value, 0) / values.length;

    return {
      roomId,
      sensorType,
      day,
      avgValue: Number(avgValue.toFixed(2)),
      minValue: Number(Math.min(...values).toFixed(2)),
      maxValue: Number(Math.max(...values).toFixed(2)),
      sampleCount: values.length,
    };
  }

  private getDashboardSnapshot(buildingId?: string) {
    const sensors = buildingId
      ? this.state.sensors.filter((sensor) => sensor.buildingId === buildingId)
      : this.state.sensors;
    const sensorIds = new Set(sensors.map((sensor) => sensor.sensorId));
    const recentCutoff = new Date(Date.now() - 60 * 60 * 1000);

    return {
      buildingCount: this.state.buildings.length,
      roomCount: this.state.rooms.length,
      sensorCount: sensors.length,
      activeAlerts: this.state.alerts.filter(
        (alert) =>
          sensorIds.has(alert.sensorId) &&
          (alert.resolvedAt === null ||
            new Date(alert.resolvedAt) > new Date()),
      ).length,
      measurementsLastHour: this.state.measurements.filter(
        (measurement) =>
          sensorIds.has(measurement.sensorId) &&
          new Date(measurement.recordedAt) >= recentCutoff,
      ).length,
      latestStatusBreakdown: this.state.currentStates
        .filter((current) => sensorIds.has(current.sensorId))
        .reduce(
          (accumulator, current) => {
            accumulator[current.status] += 1;
            return accumulator;
          },
          {
            normal: 0,
            warning: 0,
            critical: 0,
            offline: 0,
          } satisfies Record<SensorStatus, number>,
        ),
    };
  }

  private getDefaultSensor(buildingId?: string) {
    if (!buildingId) {
      return this.state.sensors[0];
    }

    return (
      this.state.sensors.find(
        (sensor) =>
          sensor.buildingId === buildingId &&
          sensor.sensorType === 'temperature',
      ) ?? this.state.sensors.find((sensor) => sensor.buildingId === buildingId)
    );
  }

  private getSensor(sensorId: string) {
    const sensor = this.state.sensors.find(
      (item) => item.sensorId === sensorId,
    );

    if (!sensor) {
      throw new NotFoundException(`Sensor ${sensorId} was not found.`);
    }

    return sensor;
  }

  private ensureSensor(sensorId: string) {
    this.getSensor(sensorId);
  }

  private ensureBuilding(buildingId: string) {
    const building = this.state.buildings.find(
      (item) => item.id === buildingId,
    );

    if (!building) {
      throw new NotFoundException(`Building ${buildingId} was not found.`);
    }
  }

  private ensureRoom(roomId: string) {
    const room = this.state.rooms.find((item) => item.id === roomId);

    if (!room) {
      throw new NotFoundException(`Room ${roomId} was not found.`);
    }
  }

  private parseDate(value?: string) {
    if (!value) {
      return undefined;
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid date value: ${value}`);
    }

    return parsed;
  }

  private isWithinRange(value: string, from?: Date, to?: Date) {
    const timestamp = new Date(value).getTime();

    if (from && timestamp < from.getTime()) {
      return false;
    }

    if (to && timestamp > to.getTime()) {
      return false;
    }

    return true;
  }

  private upsertCurrentState(
    buildingId: string,
    measurement: MeasurementRecord,
  ) {
    const current = this.state.currentStates.find(
      (item) => item.sensorId === measurement.sensorId,
    );

    if (current) {
      current.lastValue = measurement.value;
      current.lastRecorded = measurement.recordedAt;
      current.status = measurement.status;
      return;
    }

    this.state.currentStates.push({
      buildingId,
      sensorId: measurement.sensorId,
      lastValue: measurement.value,
      lastRecorded: measurement.recordedAt,
      status: measurement.status,
    });
  }

  private classifyStatus(
    sensorType: SensorType,
    value: number,
    thresholds: SensorThresholds,
  ): SensorStatus {
    if (sensorType === 'motion') {
      if (value >= thresholds.critical) {
        return 'critical';
      }

      if (value >= thresholds.warning) {
        return 'warning';
      }

      return 'normal';
    }

    if (value >= thresholds.critical) {
      return 'critical';
    }

    if (value >= thresholds.warning) {
      return 'warning';
    }

    return 'normal';
  }

  private classifyHeatmapIntensity(sensorType: SensorType, avgValue: number) {
    const defaults: Record<SensorType, { low: number; medium: number }> = {
      temperature: { low: 18, medium: 25 },
      humidity: { low: 40, medium: 60 },
      pressure: { low: 1008, medium: 1016 },
      co2: { low: 700, medium: 1000 },
      motion: { low: 1, medium: 3 },
    };
    const thresholds = defaults[sensorType];

    if (avgValue >= thresholds.medium) {
      return 'high';
    }

    if (avgValue >= thresholds.low) {
      return 'medium';
    }

    return 'low';
  }

  private severityWeight(status: SensorStatus | AlertSeverity) {
    switch (status) {
      case 'critical':
        return 3;
      case 'warning':
        return 2;
      case 'offline':
        return 1;
      default:
        return 0;
    }
  }
}
