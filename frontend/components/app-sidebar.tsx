"use client";

import * as React from "react";
import {
  ActivityIcon,
  AlertTriangleIcon,
  Building2Icon,
  FactoryIcon,
  GaugeIcon,
  LayoutDashboardIcon,
  MapIcon,
  RadarIcon,
  SirenIcon,
  ThermometerIcon,
} from "lucide-react";
import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

const data = {
  user: {
    name: "Facility Ops",
    email: "ops@smartsense.local",
    avatar: "",
  },
  teams: [
    {
      buildingId: "building-a",
      name: "Engineering Hall",
      logo: <Building2Icon className="size-4" />,
      plan: "Campus",
    },
    {
      buildingId: "building-b",
      name: "Logistics Depot",
      logo: <FactoryIcon className="size-4" />,
      plan: "Warehouse",
    },
  ],
  navMain: [
    {
      title: "Overview",
      url: "/dashboard",
      icon: <LayoutDashboardIcon className="size-4" />,
      isActive: true,
      items: [
        { title: "KPI Snapshot", url: "/dashboard#overview" },
        { title: "Building Map", url: "/dashboard#heatmap" },
        { title: "Sensor Inventory", url: "/dashboard#sensors" },
      ],
    },
    {
      title: "Analytics",
      url: "/dashboard#analytics",
      icon: <RadarIcon className="size-4" />,
      items: [
        { title: "Heatmap", url: "/dashboard#heatmap" },
        { title: "Anomalies", url: "/dashboard#anomalies" },
        { title: "Alert Stream", url: "/dashboard#alerts" },
      ],
    },
    {
      title: "Sensors",
      url: "/sensors/sensor-temp-a101",
      icon: <ThermometerIcon className="size-4" />,
      items: [
        { title: "Robotics Lab Temp", url: "/sensors/sensor-temp-a101" },
        { title: "Warehouse CO2", url: "/sensors/sensor-co2-b002" },
        { title: "Dock Motion", url: "/sensors/sensor-motion-b101" },
      ],
    },
    {
      title: "Operations",
      url: "/dashboard#alerts",
      icon: <SirenIcon className="size-4" />,
      items: [
        { title: "Threshold Breaches", url: "/dashboard#alerts" },
        { title: "Batch Ingestion", url: "/dashboard#ingestion" },
        { title: "Live States", url: "/dashboard#overview" },
      ],
    },
  ],
  projects: [
    {
      name: "Engineering Hall",
      url: "/dashboard#overview",
      icon: <GaugeIcon className="size-4" />,
    },
    {
      name: "Logistics Depot",
      url: "/dashboard#heatmap",
      icon: <MapIcon className="size-4" />,
    },
    {
      name: "Incident Queue",
      url: "/dashboard#alerts",
      icon: <AlertTriangleIcon className="size-4" />,
    },
    {
      name: "Live Telemetry",
      url: "/dashboard#ingestion",
      icon: <ActivityIcon className="size-4" />,
    },
  ],
};

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" variant="inset" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
