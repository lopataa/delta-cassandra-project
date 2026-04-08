import {
  Building,
  MeasurementRecord,
  Room,
  SensorMetadata,
  SensorStatus,
  SmartSenseState,
  SensorType,
} from './smartsense.types';

type MutableState = SmartSenseState & { alertSequence: number };

const HOURS_OF_HISTORY = 48;

const buildings: Building[] = [
  {
    id: 'building-a',
    name: 'Engineering Hall',
    code: 'ENG-A',
    description: 'Main classroom building with labs and seminar rooms.',
  },
  {
    id: 'building-b',
    name: 'Logistics Depot',
    code: 'LOG-B',
    description: 'Warehouse and loading area for inventory and deliveries.',
  },
];

const rooms: Room[] = [
  {
    id: 'room-a101',
    buildingId: 'building-a',
    name: 'Robotics Lab',
    floor: '1',
    zone: 'North Wing',
  },
  {
    id: 'room-a102',
    buildingId: 'building-a',
    name: 'Lecture Hub',
    floor: '1',
    zone: 'Central Wing',
  },
  {
    id: 'room-a201',
    buildingId: 'building-a',
    name: 'Server Room',
    floor: '2',
    zone: 'West Wing',
  },
  {
    id: 'room-b001',
    buildingId: 'building-b',
    name: 'Cold Storage',
    floor: 'Ground',
    zone: 'Zone A',
  },
  {
    id: 'room-b002',
    buildingId: 'building-b',
    name: 'Packaging Line',
    floor: 'Ground',
    zone: 'Zone B',
  },
  {
    id: 'room-b101',
    buildingId: 'building-b',
    name: 'Dispatch Dock',
    floor: '1',
    zone: 'Zone C',
  },
];

const sensors: SensorMetadata[] = [
  createSensor(
    'sensor-temp-a101',
    'building-a',
    'room-a101',
    'temperature',
    '°C',
    'Ambient temperature in the robotics lab.',
    { warning: 27, critical: 30 },
  ),
  createSensor(
    'sensor-co2-a101',
    'building-a',
    'room-a101',
    'co2',
    'ppm',
    'CO2 concentration near student workbenches.',
    { warning: 1000, critical: 1400 },
  ),
  createSensor(
    'sensor-humidity-a102',
    'building-a',
    'room-a102',
    'humidity',
    '%',
    'Humidity monitoring for lecture comfort.',
    { warning: 68, critical: 76 },
  ),
  createSensor(
    'sensor-motion-a102',
    'building-a',
    'room-a102',
    'motion',
    'events',
    'Motion counter for occupancy estimation.',
    { warning: 2, critical: 4 },
  ),
  createSensor(
    'sensor-pressure-a201',
    'building-a',
    'room-a201',
    'pressure',
    'hPa',
    'Pressure stability around server cooling units.',
    { warning: 1018, critical: 1024 },
  ),
  createSensor(
    'sensor-temp-b001',
    'building-b',
    'room-b001',
    'temperature',
    '°C',
    'Temperature monitoring for chilled goods.',
    { warning: 10, critical: 14 },
  ),
  createSensor(
    'sensor-humidity-b002',
    'building-b',
    'room-b002',
    'humidity',
    '%',
    'Humidity sensor on the packaging line.',
    { warning: 70, critical: 78 },
  ),
  createSensor(
    'sensor-co2-b002',
    'building-b',
    'room-b002',
    'co2',
    'ppm',
    'Air quality sensor near conveyor workers.',
    { warning: 950, critical: 1300 },
  ),
  createSensor(
    'sensor-motion-b101',
    'building-b',
    'room-b101',
    'motion',
    'events',
    'Loading dock movement events.',
    { warning: 3, critical: 5 },
  ),
  createSensor(
    'sensor-pressure-b101',
    'building-b',
    'room-b101',
    'pressure',
    'hPa',
    'Pressure fluctuations near dock doors.',
    { warning: 1019, critical: 1025 },
  ),
];

function createSensor(
  sensorId: string,
  buildingId: string,
  roomId: string,
  sensorType: SensorType,
  unit: string,
  description: string,
  thresholds: { warning: number; critical: number },
): SensorMetadata {
  const building = buildings.find((item) => item.id === buildingId);
  const room = rooms.find((item) => item.id === roomId);

  if (!building || !room) {
    throw new Error(`Missing building or room for sensor ${sensorId}`);
  }

  return {
    buildingId,
    buildingName: building.name,
    roomId,
    roomName: room.name,
    sensorId,
    sensorType,
    unit,
    description,
    installedAt: new Date('2025-09-01T08:00:00.000Z').toISOString(),
    active: true,
    thresholds,
  };
}

export function createDemoState(): SmartSenseState {
  const now = new Date();
  const state: MutableState = {
    buildings: structuredClone(buildings),
    rooms: structuredClone(rooms),
    sensors: structuredClone(sensors),
    measurements: [],
    currentStates: [],
    alerts: [],
    alertSequence: 1,
  };

  for (const [sensorIndex, sensor] of state.sensors.entries()) {
    let previousStatus: SensorStatus = 'normal';

    for (let hourOffset = HOURS_OF_HISTORY; hourOffset >= 0; hourOffset -= 2) {
      const recordedAt = new Date(now.getTime() - hourOffset * 60 * 60 * 1000);
      const value = createMeasurementValue(
        sensor.sensorType,
        sensorIndex,
        hourOffset,
      );
      const status = classifyStatus(
        sensor.sensorType,
        value,
        sensor.thresholds,
      );
      const measurement: MeasurementRecord = {
        sensorId: sensor.sensorId,
        bucket: recordedAt.toISOString().slice(0, 10),
        recordedAt: recordedAt.toISOString(),
        value,
        status,
      };

      state.measurements.push(measurement);
      upsertCurrentState(
        state,
        sensor.sensorId,
        sensor.buildingId,
        measurement,
      );

      if (status === 'warning' || status === 'critical') {
        state.alerts.push({
          sensorId: sensor.sensorId,
          buildingId: sensor.buildingId,
          alertId: `alert-${state.alertSequence++}`,
          createdAt: measurement.recordedAt,
          severity: status,
          message: alertMessage(sensor.sensorType, status, value),
          value,
          threshold:
            status === 'critical'
              ? sensor.thresholds.critical
              : sensor.thresholds.warning,
          resolvedAt:
            hourOffset > 6 || previousStatus === 'critical'
              ? new Date(recordedAt.getTime() + 60 * 60 * 1000).toISOString()
              : null,
        });
      }

      previousStatus = status;
    }
  }

  return {
    buildings: state.buildings,
    rooms: state.rooms,
    sensors: state.sensors,
    measurements: state.measurements,
    currentStates: state.currentStates,
    alerts: state.alerts.sort((left, right) =>
      right.createdAt.localeCompare(left.createdAt),
    ),
  };
}

function createMeasurementValue(
  sensorType: SensorType,
  sensorIndex: number,
  hourOffset: number,
): number {
  const step = HOURS_OF_HISTORY - hourOffset;
  const wave = Math.sin((step + sensorIndex) / 3);
  const burst = step % 12 === 0 ? 1 : 0;

  switch (sensorType) {
    case 'temperature': {
      const base = sensorIndex >= 5 ? 7 : 23;
      const anomaly = sensorIndex === 5 && step > 28 ? 6.5 : 0;
      return round(base + wave * 1.8 + burst * 0.8 + anomaly);
    }
    case 'humidity': {
      const base = sensorIndex >= 6 ? 61 : 46;
      const anomaly = sensorIndex === 6 && step > 24 ? 11 : 0;
      return round(base + wave * 4.5 + anomaly);
    }
    case 'pressure': {
      const base = 1013;
      const anomaly = sensorIndex === 9 && step > 30 ? 9 : 0;
      return round(base + wave * 2.4 + anomaly);
    }
    case 'co2': {
      const base = sensorIndex >= 7 ? 780 : 720;
      const anomaly = step > 34 ? 650 : burst * 120;
      return round(base + wave * 120 + anomaly);
    }
    case 'motion': {
      const base = step % 8 === 0 ? 2 : 0;
      const anomaly = sensorIndex === 8 && step > 32 ? 3 : 0;
      return round(base + anomaly + Math.max(0, Math.sin(step / 2) * 1.5));
    }
  }
}

function classifyStatus(
  sensorType: SensorType,
  value: number,
  thresholds: { warning: number; critical: number },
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

function upsertCurrentState(
  state: MutableState,
  sensorId: string,
  buildingId: string,
  measurement: MeasurementRecord,
) {
  const current = state.currentStates.find(
    (item) => item.sensorId === sensorId,
  );

  if (current) {
    current.lastValue = measurement.value;
    current.lastRecorded = measurement.recordedAt;
    current.status = measurement.status;
    return;
  }

  state.currentStates.push({
    buildingId,
    sensorId,
    lastValue: measurement.value,
    lastRecorded: measurement.recordedAt,
    status: measurement.status,
  });
}

function alertMessage(
  sensorType: SensorType,
  status: SensorStatus,
  value: number,
) {
  return `${sensorType.toUpperCase()} ${status} threshold reached at ${value}`;
}

function round(value: number) {
  return Number(value.toFixed(2));
}
