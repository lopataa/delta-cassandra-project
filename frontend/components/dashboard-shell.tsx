"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

type DashboardShellProps = {
  title: string;
  subtitle: string;
  breadcrumbLabel: string;
  children: React.ReactNode;
};

export function DashboardShell({
  title,
  subtitle,
  breadcrumbLabel,
  children,
}: DashboardShellProps) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-[radial-gradient(circle_at_top,_rgba(22,163,74,0.08),_transparent_32%),linear-gradient(180deg,_rgba(248,250,252,0.95),_rgba(241,245,249,0.98))]">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center border-b border-border/60 bg-background/75 backdrop-blur">
          <div className="flex w-full items-center gap-3 px-4 md:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-1 data-vertical:h-4 data-vertical:self-auto"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbPage>{breadcrumbLabel}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                    {title}
                  </h1>
                  <p className="truncate text-sm text-muted-foreground">
                    {subtitle}
                  </p>
                </div>
                <div className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 md:block">
                  Cassandra-first telemetry dashboard
                </div>
              </div>
            </div>
          </div>
        </header>
        <main className="flex flex-1 flex-col p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
