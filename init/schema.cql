CREATE KEYSPACE IF NOT EXISTS smartsense
WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

USE smartsense;

-- Metadata lookup for Q5 and building/room navigation.
CREATE TABLE IF NOT EXISTS buildings (
  building_id text PRIMARY KEY,
  name text,
  code text,
  description text
);

CREATE TABLE IF NOT EXISTS rooms_by_building (
  building_id text,
  room_id text,
  name text,
  floor text,
  zone text,
  PRIMARY KEY ((building_id), room_id)
);

CREATE TABLE IF NOT EXISTS sensors_by_location (
  building_id text,
  room_id text,
  sensor_id text,
  sensor_type text,
  unit text,
  description text,
  installed_at timestamp,
  active boolean,
  PRIMARY KEY ((building_id, room_id), sensor_id)
);

-- Bucket pattern for Q1 with 30 day TTL.
CREATE TABLE IF NOT EXISTS measurements_by_sensor (
  sensor_id text,
  bucket date,
  recorded_at timestamp,
  value double,
  status text,
  PRIMARY KEY ((sensor_id, bucket), recorded_at)
) WITH CLUSTERING ORDER BY (recorded_at DESC)
  AND default_time_to_live = 2592000;

-- Daily room analytics for Q2 and heatmaps.
CREATE TABLE IF NOT EXISTS daily_aggregates_by_room (
  room_id text,
  sensor_type text,
  day date,
  avg_value double,
  min_value double,
  max_value double,
  sample_count int,
  PRIMARY KEY ((room_id, sensor_type), day)
) WITH CLUSTERING ORDER BY (day DESC);

-- Latest state for Q3 and dashboard KPI cards.
CREATE TABLE IF NOT EXISTS current_sensor_state (
  building_id text,
  sensor_id text,
  last_value double,
  last_recorded timestamp,
  status text,
  PRIMARY KEY ((building_id), sensor_id)
);

-- Sensor alert history for Q4 with 90 day TTL.
CREATE TABLE IF NOT EXISTS alerts_by_sensor (
  sensor_id text,
  alert_id timeuuid,
  created_at timestamp,
  severity text,
  message text,
  value double,
  threshold double,
  resolved_at timestamp,
  PRIMARY KEY ((sensor_id), alert_id)
) WITH CLUSTERING ORDER BY (alert_id DESC)
  AND default_time_to_live = 7776000;

-- Additional denormalized read model for Q6.
CREATE TABLE IF NOT EXISTS alerts_by_building (
  building_id text,
  day date,
  alert_id timeuuid,
  sensor_id text,
  severity text,
  message text,
  value double,
  threshold double,
  resolved_at timestamp,
  PRIMARY KEY ((building_id, day), alert_id)
) WITH CLUSTERING ORDER BY (alert_id DESC)
  AND default_time_to_live = 7776000;

CREATE TABLE IF NOT EXISTS sensor_thresholds_by_sensor (
  sensor_id text PRIMARY KEY,
  warning_threshold double,
  critical_threshold double
);

BEGIN BATCH
  INSERT INTO buildings (building_id, name, code, description)
  VALUES ('building-a', 'Engineering Hall', 'ENG-A', 'Main classroom building with labs and seminar rooms.');

  INSERT INTO buildings (building_id, name, code, description)
  VALUES ('building-b', 'Logistics Depot', 'LOG-B', 'Warehouse and loading area for inventory and deliveries.');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-a', 'room-a101', 'Robotics Lab', '1', 'North Wing');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-a', 'room-a102', 'Lecture Hub', '1', 'Central Wing');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-a', 'room-a201', 'Server Room', '2', 'West Wing');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-b', 'room-b001', 'Cold Storage', 'Ground', 'Zone A');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-b', 'room-b002', 'Packaging Line', 'Ground', 'Zone B');

  INSERT INTO rooms_by_building (building_id, room_id, name, floor, zone)
  VALUES ('building-b', 'room-b101', 'Dispatch Dock', '1', 'Zone C');

  INSERT INTO sensors_by_location (building_id, room_id, sensor_id, sensor_type, unit, description, installed_at, active)
  VALUES ('building-a', 'room-a101', 'sensor-temp-a101', 'temperature', '°C', 'Ambient temperature in the robotics lab.', toTimestamp(now()), true);

  INSERT INTO sensors_by_location (building_id, room_id, sensor_id, sensor_type, unit, description, installed_at, active)
  VALUES ('building-a', 'room-a101', 'sensor-co2-a101', 'co2', 'ppm', 'CO2 concentration near student workbenches.', toTimestamp(now()), true);

  INSERT INTO sensors_by_location (building_id, room_id, sensor_id, sensor_type, unit, description, installed_at, active)
  VALUES ('building-a', 'room-a102', 'sensor-humidity-a102', 'humidity', '%', 'Humidity monitoring for lecture comfort.', toTimestamp(now()), true);

  INSERT INTO sensors_by_location (building_id, room_id, sensor_id, sensor_type, unit, description, installed_at, active)
  VALUES ('building-b', 'room-b002', 'sensor-co2-b002', 'co2', 'ppm', 'Air quality sensor near conveyor workers.', toTimestamp(now()), true);

  INSERT INTO sensor_thresholds_by_sensor (sensor_id, warning_threshold, critical_threshold)
  VALUES ('sensor-temp-a101', 27, 30);

  INSERT INTO sensor_thresholds_by_sensor (sensor_id, warning_threshold, critical_threshold)
  VALUES ('sensor-co2-a101', 1000, 1400);

  INSERT INTO sensor_thresholds_by_sensor (sensor_id, warning_threshold, critical_threshold)
  VALUES ('sensor-humidity-a102', 68, 76);

  INSERT INTO sensor_thresholds_by_sensor (sensor_id, warning_threshold, critical_threshold)
  VALUES ('sensor-co2-b002', 950, 1300);
APPLY BATCH;
