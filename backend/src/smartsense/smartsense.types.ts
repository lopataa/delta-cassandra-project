export type SensorType =
  | 'temperature'
  | 'humidity'
  | 'pressure'
  | 'co2'
  | 'motion';

export type SensorStatus = 'normal' | 'warning' | 'critical' | 'offline';
export type AlertSeverity = Exclude<SensorStatus, 'normal' | 'offline'>;

export interface Building {
  id: string;
  name: string;
  code: string;
  description: string;
}

export interface Room {
  id: string;
  buildingId: string;
  name: string;
  floor: string;
  zone: string;
}

export interface SensorThresholds {
  warning: number;
  critical: number;
}

export interface SensorMetadata {
  buildingId: string;
  buildingName: string;
  roomId: string;
  roomName: string;
  sensorId: string;
  sensorType: SensorType;
  unit: string;
  description: string;
  installedAt: string;
  active: boolean;
  thresholds: SensorThresholds;
}

export interface MeasurementRecord {
  sensorId: string;
  bucket: string;
  recordedAt: string;
  value: number;
  status: SensorStatus;
}

export interface CurrentSensorStateRecord {
  buildingId: string;
  sensorId: string;
  lastValue: number;
  lastRecorded: string;
  status: SensorStatus;
}

export interface AlertRecord {
  sensorId: string;
  buildingId: string;
  alertId: string;
  createdAt: string;
  severity: AlertSeverity;
  message: string;
  value: number;
  threshold: number;
  resolvedAt: string | null;
}

export interface DailyAggregateRecord {
  roomId: string;
  sensorType: SensorType;
  day: string;
  avgValue: number;
  minValue: number;
  maxValue: number;
  sampleCount: number;
}

export interface SmartSenseState {
  buildings: Building[];
  rooms: Room[];
  sensors: SensorMetadata[];
  measurements: MeasurementRecord[];
  currentStates: CurrentSensorStateRecord[];
  alerts: AlertRecord[];
}
