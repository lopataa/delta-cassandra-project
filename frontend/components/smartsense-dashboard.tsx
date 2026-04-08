"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangleIcon, ArrowUpRightIcon, Building2Icon, DatabaseIcon, WavesIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DashboardPageData } from "@/lib/smartsense-api";

type SmartSenseDashboardProps = {
  data: DashboardPageData;
};

const sensorTrendChartConfig = {
  value: {
    label: "Value",
    color: "var(--chart-1)",
  },
};

const anomaliesChartConfig = {
  delta: {
    label: "Delta",
    color: "var(--chart-2)",
  },
};

export function SmartSenseDashboard({ data }: SmartSenseDashboardProps) {
  const metrics = [
    {
      label: "Buildings",
      value: data.overview.metrics.buildingCount,
      detail: `${data.overview.metrics.roomCount} monitored rooms`,
      icon: Building2Icon,
    },
    {
      label: "Sensors",
      value: data.dashboard.metrics.sensorCount,
      detail: `${data.dashboard.metrics.latestStatusBreakdown.normal} normal right now`,
      icon: WavesIcon,
    },
    {
      label: "Measurements / hr",
      value: data.dashboard.metrics.measurementsLastHour,
      detail: "ONE consistency for telemetry writes",
      icon: DatabaseIcon,
    },
    {
      label: "Active Alerts",
      value: data.dashboard.metrics.activeAlerts,
      detail: "QUORUM for critical alert visibility",
      icon: AlertTriangleIcon,
    },
  ];

  const timelineData = [...data.dashboard.featuredSensor.measurements.items]
    .reverse()
    .map((measurement) => ({
      time: new Date(measurement.recordedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      value: measurement.value,
      status: measurement.status,
    }));

  const anomalyChartData = data.dashboard.anomalies.items.slice(0, 6).map((item) => ({
    sensor: item.sensorId.replace("sensor-", ""),
    delta: item.delta,
  }));

  return (
    <div className="space-y-6">
      <section
        id="overview"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <Card
            key={metric.label}
            className="border-border/60 bg-card/90 shadow-sm shadow-emerald-950/5"
          >
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <CardDescription>{metric.label}</CardDescription>
                <CardTitle className="pt-2 text-3xl font-semibold tracking-tight">
                  {metric.value}
                </CardTitle>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-emerald-700">
                <metric.icon className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{metric.detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Featured sensor detail</CardDescription>
            <CardTitle className="flex items-center justify-between gap-3">
              <span>{data.dashboard.featuredSensor.metadata.description}</span>
              <Link
                href={`/sensors/${data.dashboard.featuredSensor.metadata.sensorId}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800"
              >
                Open detail
                <ArrowUpRightIcon className="size-4" />
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={data.dashboard.featuredSensor.current.current.status} />
              <Badge variant="outline">
                {data.dashboard.featuredSensor.metadata.roomName}
              </Badge>
              <Badge variant="outline">
                {data.dashboard.featuredSensor.metadata.buildingName}
              </Badge>
            </div>
            <ChartContainer
              config={sensorTrendChartConfig}
              className="h-[280px] w-full"
            >
              <LineChart accessibilityLayer data={timelineData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  dataKey="value"
                  type="monotone"
                  stroke="var(--color-value)"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
            <div className="grid gap-3 md:grid-cols-3">
              <MetricTile
                label="Current value"
                value={`${data.dashboard.featuredSensor.current.current.lastValue} ${data.dashboard.featuredSensor.metadata.unit}`}
              />
              <MetricTile
                label="Last update"
                value={new Date(
                  data.dashboard.featuredSensor.current.current.lastRecorded,
                ).toLocaleString()}
              />
              <MetricTile
                label="Recent alerts"
                value={String(data.dashboard.featuredSensor.alerts.total)}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Building snapshot</CardDescription>
            <CardTitle>Current operational profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricTile
                label="Critical anomalies"
                value={String(data.dashboard.anomalies.summary.critical)}
              />
              <MetricTile
                label="Warning anomalies"
                value={String(data.dashboard.anomalies.summary.warning)}
              />
              <MetricTile
                label="Tracked rooms"
                value={String(data.dashboard.heatmap.rooms.length)}
              />
              <MetricTile
                label="Visible sensors"
                value={String(data.dashboard.sensors.total)}
              />
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 text-sky-950">
              <p className="font-medium">Selected building focus</p>
              <p className="mt-1 text-sm text-sky-900">
                Use the team switcher in the sidebar to move between
                Engineering Hall and Logistics Depot. The dashboard, heatmap,
                anomalies, and featured sensor all follow the selected
                building.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section
        id="heatmap"
        className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]"
      >
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Building overview</CardDescription>
            <CardTitle>Room heatmap for {data.dashboard.heatmap.type}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {data.dashboard.heatmap.rooms.map((room) => (
              <div
                key={room.roomId}
                className={`rounded-2xl border p-4 ${heatmapClasses[room.intensity]}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{room.roomName}</p>
                    <p className="text-xs text-muted-foreground">
                      Floor {room.floor} · {room.zone}
                    </p>
                  </div>
                  <Badge variant="secondary">{room.intensity}</Badge>
                </div>
                <div className="pt-6">
                  <p className="text-3xl font-semibold tracking-tight">
                    {room.avgValue}
                  </p>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    average value
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card
          id="analytics"
          className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5"
        >
          <CardHeader>
            <CardDescription>Anomaly analytics</CardDescription>
            <CardTitle>Deviation from recent rolling average</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ChartContainer
              config={anomaliesChartConfig}
              className="h-[280px] w-full"
            >
              <BarChart accessibilityLayer data={anomalyChartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="sensor"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="delta"
                  radius={10}
                  fill="var(--color-delta)"
                >
                  <LabelList
                    position="top"
                    offset={10}
                    className="fill-foreground"
                    fontSize={12}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
            <div
              id="anomalies"
              className="grid gap-3"
            >
              {data.dashboard.anomalies.items.slice(0, 4).map((item) => (
                <div
                  key={item.sensorId}
                  className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-muted/30 p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <span className="font-medium">{item.roomName}</span>
                    </div>
                    <p className="pt-1 text-sm text-muted-foreground">
                      {item.sensorId} · latest {item.latestValue} · rolling
                      average {item.averageValue}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-semibold">{item.delta}</p>
                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      delta
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section
        id="alerts"
        className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]"
      >
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Alert history</CardDescription>
            <CardTitle>Recent building alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sensor</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead>Raised</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.dashboard.alerts.items.slice(0, 6).map((alert) => (
                  <TableRow key={alert.alertId}>
                    <TableCell className="font-medium">{alert.sensorId}</TableCell>
                    <TableCell>
                      <StatusBadge status={alert.severity} />
                    </TableCell>
                    <TableCell>{alert.value}</TableCell>
                    <TableCell>{alert.threshold}</TableCell>
                    <TableCell>
                      {new Date(alert.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card
          id="sensors"
          className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5"
        >
          <CardHeader>
            <CardDescription>Sensor inventory</CardDescription>
            <CardTitle>Registered devices and live status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.sensors.items.slice(0, 8).map((sensor) => (
              <Link
                key={sensor.sensorId}
                href={`/sensors/${sensor.sensorId}`}
                className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/80 px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <div>
                  <p className="font-medium">{sensor.description}</p>
                  <p className="text-sm text-muted-foreground">
                    {sensor.buildingName} · {sensor.roomName}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={sensor.current?.status ?? "offline"} />
                  <ArrowUpRightIcon className="size-4 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Coverage matrix</CardDescription>
            <CardTitle>Required queries Q1-Q6</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(data.overview.queryCoverage).map(([query, route]) => (
              <div
                key={query}
                className="flex items-center justify-between rounded-2xl border border-border/60 bg-muted/30 px-4 py-3"
              >
                <span className="font-medium">{query}</span>
                <code className="text-xs text-muted-foreground">{route}</code>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Current state breakdown</CardDescription>
            <CardTitle>Live distribution of sensor health</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                count: {
                  label: "Sensors",
                  color: "var(--chart-3)",
                },
              }}
              className="h-[260px] w-full"
            >
              <AreaChart
                accessibilityLayer
                data={Object.entries(data.dashboard.metrics.latestStatusBreakdown).map(
                  ([status, count]) => ({
                    status,
                    count,
                  }),
                )}
              >
                <defs>
                  <linearGradient id="statusFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-count)" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="var(--color-count)" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="status" tickLine={false} axisLine={false} />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  dataKey="count"
                  type="monotone"
                  fill="url(#statusFill)"
                  stroke="var(--color-count)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-muted/30 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </p>
      <p className="pt-2 text-lg font-semibold tracking-tight">{value}</p>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: "normal" | "warning" | "critical" | "offline";
}) {
  const styles = {
    normal: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    critical: "border-rose-200 bg-rose-50 text-rose-700",
    offline: "border-slate-200 bg-slate-100 text-slate-600",
  } as const;

  return (
    <Badge variant="outline" className={styles[status]}>
      {status}
    </Badge>
  );
}

const heatmapClasses = {
  low: "border-sky-200 bg-sky-50/80",
  medium: "border-amber-200 bg-amber-50/80",
  high: "border-rose-200 bg-rose-50/80",
} as const;
