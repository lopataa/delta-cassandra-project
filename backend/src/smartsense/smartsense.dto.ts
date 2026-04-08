import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import type { SensorStatus, SensorType } from './smartsense.types';

export class CreateSensorDto {
  @IsString()
  @IsNotEmpty()
  buildingId!: string;

  @IsOptional()
  @IsString()
  buildingName?: string;

  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @IsOptional()
  @IsString()
  roomName?: string;

  @IsEnum(['temperature', 'humidity', 'pressure', 'co2', 'motion'])
  sensorType!: SensorType;

  @IsString()
  @IsNotEmpty()
  unit!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @Type(() => Number)
  @IsNumber()
  warningThreshold!: number;

  @Type(() => Number)
  @IsNumber()
  criticalThreshold!: number;
}

export class CreateMeasurementDto {
  @IsString()
  @IsNotEmpty()
  sensorId!: string;

  @Type(() => Number)
  @IsNumber()
  value!: number;

  @IsOptional()
  @IsISO8601()
  recordedAt?: string;

  @IsOptional()
  @IsEnum(['normal', 'warning', 'critical', 'offline'])
  status?: SensorStatus;
}

export class CreateMeasurementBatchDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateMeasurementDto)
  measurements!: CreateMeasurementDto[];
}

export class MeasurementsQueryDto {
  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}

export class SensorAlertsQueryDto {
  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class RoomDailyQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.length > 0
      ? value
      : new Date().toISOString().slice(0, 10),
  )
  @IsString()
  date?: string;

  @IsOptional()
  @IsEnum(['temperature', 'humidity', 'pressure', 'co2', 'motion'])
  type?: SensorType;
}

export class BuildingAlertsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  days?: number;
}

export class HeatmapQueryDto {
  @IsOptional()
  @IsString()
  building?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.length > 0
      ? value
      : new Date().toISOString().slice(0, 10),
  )
  @IsString()
  day?: string;

  @IsOptional()
  @IsEnum(['temperature', 'humidity', 'pressure', 'co2', 'motion'])
  type?: SensorType;
}

export class AnomaliesQueryDto {
  @IsOptional()
  @IsString()
  building?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  hours?: number;
}
