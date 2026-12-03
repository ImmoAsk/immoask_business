"use client";

import { KpiGridSkeleton, PanelSkeleton, RowsPanelSkeleton } from "@/components/ui/page_skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceScopeNotice } from "@/features/workspace/components";
import { cn } from "@/lib/cn";
import { useDashboardData } from "../hooks/use_dashboard_data";
import { DashboardActionsReminder } from "./dashboard_actions_reminder";
import { DashboardCardVersement } from "./dashboard_card_versement";
import { DashboardEncaissementCourbe } from "./dashboard_encaissement_courbe";
import { DashboardGreeting } from "./dashboard_greeting";
import { DashboardKpiGrid } from "./dashboard_kpi";
import { DashboardRecentEncaissement } from "./dashboard_recent_encaissement";
import { dashboardPanel } from "./dashboard_styles";

/**
 * Owner dashboard: greeting, KPIs, collections chart, next payout, latest payments, reminders.
 * Every block follows the management contract and month picked in the header.
 */
export function Dashboard() {
  const { data, isLoading, error } = useDashboardData();

  // Also covers a failed change of contract or month: the previous figures would be wrong for it.
  if (error) {
    return (
      <p role="alert" className={cn(dashboardPanel, "mx-auto max-w-[1400px] p-6 text-sm text-zinc-600 dark:text-zinc-300")}>
        {error}
      </p>
    );
  }

  return (
    <>
      {isLoading || !data ? <DashboardSkeleton /> : null}
      {/* Hidden rather than removed while the next selection loads, so the blocks keep their state (chart period…). */}
      {data ? (
        <div hidden={isLoading} className="mx-auto flex max-w-[1400px] flex-col gap-8">
          <div className="flex flex-col gap-3">
            <DashboardGreeting greeting={data.greeting} />
            <WorkspaceScopeNotice className="self-start" />
          </div>
          <DashboardKpiGrid kpis={data.kpis} />

          <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="flex min-w-0 flex-col gap-8">
              <DashboardEncaissementCourbe points={data.encaissements} />
              <DashboardRecentEncaissement
                encaissements={data.recentEncaissements}
                total={data.recentEncaissementsTotal}
                month={data.greeting.month}
              />
            </div>
            <div className="flex flex-col gap-8">
              <DashboardCardVersement versement={data.versement} />
              <DashboardActionsReminder reminders={data.reminders} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Placeholder blocks while the dashboard loads. */
function DashboardSkeleton() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-8">
      <p role="status" className="sr-only">
        Chargement du tableau de bord…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-6 w-full max-w-xl" />
      </div>
      <KpiGridSkeleton />
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-8">
          <PanelSkeleton />
          <RowsPanelSkeleton rows={4} />
        </div>
        <div className="flex flex-col gap-8">
          <PanelSkeleton />
          <PanelSkeleton />
        </div>
      </div>
    </div>
  );
}
