import { DashboardShell } from "@/components/dashboard-shell";
import { SmartSenseDashboard } from "@/components/smartsense-dashboard";
import { getDashboardPageData } from "@/lib/smartsense-api";

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<{
    building?: string;
  }>;
};

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const { building } = await searchParams;
  const data = await getDashboardPageData(building);
  const selectedBuildingId =
    data.dashboard.heatmap.buildingId ?? data.overview.defaultBuildingId;
  const selectedBuilding = data.overview.buildings.find(
    (item) => item.id === selectedBuildingId,
  );

  return (
    <DashboardShell
      title={selectedBuilding?.name ?? "SmartSense Overview"}
      breadcrumbLabel="Dashboard"
      subtitle={
        selectedBuilding
          ? `${selectedBuilding.code} · ${selectedBuilding.description}`
          : "High-frequency IoT telemetry, live anomalies, and room-level heatmaps."
      }
    >
      <SmartSenseDashboard data={data} />
    </DashboardShell>
  );
}
