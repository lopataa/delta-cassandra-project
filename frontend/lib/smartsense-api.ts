export type SensorStatus = "normal" | "warning" | "critical" | "offline";
export type AlertSeverity = "warning" | "critical";

export type OverviewResponse = {
  name: string;
  description: string;
  defaultBuildingId: string | null;
  defaultSensorId: string | null;
  metrics: {
    buildingCount: number;
    roomCount: number;
    sensorCount: number;
    activeAlerts: number;
    measurementsLastHour: number;
    latestStatusBreakdown: Record<SensorStatus, number>;
  };
  buildings: Array<{
    id: string;
    name: string;
    code: string;
    description: string;
    rooms: number;
    sensors: number;
  }>;
  queryCoverage: Record<string, string>;
};

export type SensorItem = {
  buildingId: string;
  buildingName: string;
  roomId: string;
  roomName: string;
  sensorId: string;
  sensorType: string;
  unit: string;
  description: string;
  installedAt: string;
  active: boolean;
  thresholds: {
    warning: number;
    critical: number;
  };
  current?: {
    buildingId: string;
    sensorId: string;
    lastValue: number;
    lastRecorded: string;
    status: SensorStatus;
  };
};

export type SensorsResponse = {
  total: number;
  items: SensorItem[];
};

export type MeasurementItem = {
  sensorId: string;
  bucket: string;
  recordedAt: string;
  value: number;
  status: SensorStatus;
};

export type AlertItem = {
  sensorId: string;
  buildingId: string;
  alertId: string;
  createdAt: string;
  severity: AlertSeverity;
  message: string;
  value: number;
  threshold: number;
  resolvedAt: string | null;
};

export type DashboardResponse = {
  generatedAt: string;
  metrics: OverviewResponse["metrics"];
  sensors: SensorsResponse;
  heatmap: {
    buildingId: string;
    day: string;
    type: string;
    rooms: Array<{
      roomId: string;
      roomName: string;
      floor: string;
      zone: string;
      avgValue: number;
      intensity: "low" | "medium" | "high";
    }>;
  };
  anomalies: {
    buildingId: string;
    hours: number;
    summary: {
      total: number;
      critical: number;
      warning: number;
    };
    items: Array<{
      sensorId: string;
      roomId: string;
      roomName: string;
      sensorType: string;
      status: SensorStatus;
      latestValue: number;
      averageValue: number;
      delta: number;
      alertCount: number;
    }>;
  };
  alerts: {
    buildingId: string;
    days: number;
    total: number;
    items: AlertItem[];
  };
  featuredSensor: {
    metadata: SensorItem;
    current: {
      sensor: SensorItem;
      current: {
        buildingId: string;
        sensorId: string;
        lastValue: number;
        lastRecorded: string;
        status: SensorStatus;
      };
    };
    measurements: {
      sensorId: string;
      total: number;
      items: MeasurementItem[];
    };
    alerts: {
      sensorId: string;
      total: number;
      items: AlertItem[];
    };
  };
};

export type SensorDetailPageData = {
  current: {
    sensor: SensorItem;
    current: {
      buildingId: string;
      sensorId: string;
      lastValue: number;
      lastRecorded: string;
      status: SensorStatus;
    };
  };
  measurements: {
    sensorId: string;
    total: number;
    items: MeasurementItem[];
  };
  alerts: {
    sensorId: string;
    total: number;
    items: AlertItem[];
  };
};

export type DashboardPageData = {
  overview: OverviewResponse;
  dashboard: DashboardResponse;
  sensors: SensorsResponse;
};

export async function getDashboardPageData(
  buildingId?: string,
): Promise<DashboardPageData> {
  const dashboardPath = buildingId
    ? `/api/dashboard?building=${encodeURIComponent(buildingId)}`
    : "/api/dashboard";

  const [overview, dashboard, sensors] = await Promise.all([
    fetchJson<OverviewResponse>("/api"),
    fetchJson<DashboardResponse>(dashboardPath),
    fetchJson<SensorsResponse>("/api/sensors"),
  ]);

  return {
    overview,
    dashboard,
    sensors,
  };
}

export async function getSensorDetailPageData(
  sensorId: string,
): Promise<SensorDetailPageData> {
  const [current, measurements, alerts] = await Promise.all([
    fetchJson<SensorDetailPageData["current"]>(`/api/sensors/${sensorId}/current`),
    fetchJson<SensorDetailPageData["measurements"]>(
      `/api/sensors/${sensorId}/measurements?limit=24`,
    ),
    fetchJson<SensorDetailPageData["alerts"]>(
      `/api/sensors/${sensorId}/alerts`,
    ),
  ]);

  return {
    current,
    measurements,
    alerts,
  };
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: ${response.status}`);
  }

  return (await response.json()) as T;
}

function getApiBaseUrl() {
  return process.env.SMARTSENSE_API_BASE_URL ?? "http://127.0.0.1:3000";
}
