import { DashboardShell } from "@/components/dashboard-shell";
import { SensorDetailView } from "@/components/sensor-detail-view";
import { getSensorDetailPageData } from "@/lib/smartsense-api";

export const dynamic = "force-dynamic";

type SensorPageProps = {
  params: Promise<{
    sensorId: string;
  }>;
};

export default async function SensorPage({ params }: SensorPageProps) {
  const { sensorId } = await params;
  const data = await getSensorDetailPageData(sensorId);

  return (
    <DashboardShell
      title={data.current.sensor.description}
      breadcrumbLabel="Sensor Detail"
      subtitle={`${data.current.sensor.roomName} · ${data.current.sensor.buildingName} · ${data.current.sensor.sensorType.toUpperCase()}`}
    >
      <SensorDetailView data={data} />
    </DashboardShell>
  );
}
