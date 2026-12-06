"use client";

import { useSession } from "@/features/auth/hooks/use_session";
import { useWorkspace } from "@/features/workspace/hooks/workspace_context";
import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { WORKSPACE_ALL } from "@/features/workspace/types";
import { getDashboardSourcesForUser } from "@/lib/api/dashboard/dashboard.services";
import type { DashboardSources } from "@/lib/api/dashboard/dashboard.types";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { DashboardData } from "../types";
import { toDashboardData } from "./dashboard_mapper";

export type UseDashboardDataResult = {
  data: DashboardData | null;
  isLoading: boolean;
  error: string | null;
};

/** The user's data, and the day it was loaded on (read here, on the client, not while rendering). */
async function loadDashboard(user: ScopedUser): Promise<{ sources: DashboardSources; today: string }> {
  return { sources: await getDashboardSourcesForUser(user), today: todayIso() };
}

/**
 * The dashboard for the contract and month picked in the header, from the signed-in user's data (loaded once; a new
 * contract or month is computed without a request). "Toute la période" shows the month in progress.
 */
export function useDashboardData(): UseDashboardDataResult {
  const { selection, isLoading: workspaceLoading } = useWorkspace();
  const session = useSession();
  const loaded = useUserResource(loadDashboard);
  if (!loaded.data || workspaceLoading) {
    return { data: null, isLoading: loaded.isLoading || workspaceLoading, error: loaded.error };
  }

  const { sources, today } = loaded.data;
  const contract = selection.contract === WORKSPACE_ALL ? null : selection.contract;
  const month = selection.period === WORKSPACE_ALL ? today.slice(0, 7) : selection.period;
  const firstName = session?.user.fullName.trim().split(/\s+/)[0] ?? "";
  return { data: toDashboardData(sources, { contract, month }, today, firstName), isLoading: false, error: null };
}
