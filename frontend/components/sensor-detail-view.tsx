"use client";

import { ActivityIcon, AlertTriangleIcon, Clock3Icon, WavesIcon } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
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
import type { SensorDetailPageData } from "@/lib/smartsense-api";

type SensorDetailViewProps = {
  data: SensorDetailPageData;
};

export function SensorDetailView({ data }: SensorDetailViewProps) {
  const measurementSeries = [...data.measurements.items]
    .reverse()
    .map((measurement) => ({
      time: new Date(measurement.recordedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      value: measurement.value,
      status: measurement.status,
    }));

  const alertTrend = [...data.alerts.items]
    .reverse()
    .map((alert, index) => ({
      index: index + 1,
      threshold: alert.threshold,
      value: alert.value,
    }));

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DetailMetric
          icon={WavesIcon}
          label="Current value"
          value={`${data.current.current.lastValue} ${data.current.sensor.unit}`}
        />
        <DetailMetric
          icon={ActivityIcon}
          label="Current status"
          value={data.current.current.status}
          badgeTone={data.current.current.status}
        />
        <DetailMetric
          icon={Clock3Icon}
          label="Last reading"
          value={new Date(data.current.current.lastRecorded).toLocaleString()}
        />
        <DetailMetric
          icon={AlertTriangleIcon}
          label="Alert count"
          value={String(data.alerts.total)}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Time-series history</CardDescription>
            <CardTitle>Recent sensor measurements</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: {
                  label: "Value",
                  color: "var(--chart-1)",
                },
              }}
              className="h-[320px] w-full"
            >
              <LineChart accessibilityLayer data={measurementSeries}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="time" tickLine={false} axisLine={false} />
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
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Sensor metadata</CardDescription>
            <CardTitle>Deployment context</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <MetadataRow label="Sensor ID" value={data.current.sensor.sensorId} />
            <MetadataRow label="Type" value={data.current.sensor.sensorType} />
            <MetadataRow label="Building" value={data.current.sensor.buildingName} />
            <MetadataRow label="Room" value={data.current.sensor.roomName} />
            <MetadataRow label="Installed" value={new Date(data.current.sensor.installedAt).toLocaleDateString()} />
            <MetadataRow label="Thresholds" value={`warn ${data.current.sensor.thresholds.warning} · crit ${data.current.sensor.thresholds.critical}`} />
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
              <p className="font-medium">Modeled for Cassandra buckets</p>
              <p className="mt-1 text-emerald-800">
                Measurements are grouped by day buckets and sorted by descending
                measurement time to support Q1 efficiently.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Alert trend</CardDescription>
            <CardTitle>Threshold breaches over time</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: {
                  label: "Value",
                  color: "var(--chart-2)",
                },
                threshold: {
                  label: "Threshold",
                  color: "var(--chart-5)",
                },
              }}
              className="h-[260px] w-full"
            >
              <AreaChart accessibilityLayer data={alertTrend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="index" tickLine={false} axisLine={false} />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  dataKey="threshold"
                  type="monotone"
                  stroke="var(--color-threshold)"
                  fill="var(--color-threshold)"
                  fillOpacity={0.08}
                />
                <Area
                  dataKey="value"
                  type="monotone"
                  stroke="var(--color-value)"
                  fill="var(--color-value)"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
          <CardHeader>
            <CardDescription>Alert history</CardDescription>
            <CardTitle>Recent breaches for this sensor</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Severity</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Raised</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.alerts.items.slice(0, 8).map((alert) => (
                  <TableRow key={alert.alertId}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={badgeStyles[alert.severity]}
                      >
                        {alert.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>{alert.message}</TableCell>
                    <TableCell>{alert.value}</TableCell>
                    <TableCell>{new Date(alert.createdAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function DetailMetric({
  icon: Icon,
  label,
  value,
  badgeTone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  badgeTone?: "normal" | "warning" | "critical" | "offline";
}) {
  return (
    <Card className="border-border/60 bg-card/95 shadow-sm shadow-emerald-950/5">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="pt-2 text-xl font-semibold tracking-tight">
            {value}
          </CardTitle>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-emerald-700">
          <Icon className="size-4" />
        </div>
      </CardHeader>
      {badgeTone ? (
        <CardContent className="pt-0">
          <Badge variant="outline" className={badgeStyles[badgeTone]}>
            {badgeTone}
          </Badge>
        </CardContent>
      ) : null}
    </Card>
  );
}

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-muted/30 px-4 py-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium">{value}</span>
    </div>
  );
}

const badgeStyles = {
  normal: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  offline: "border-slate-200 bg-slate-100 text-slate-600",
} as const;
