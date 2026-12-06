"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getMaintenancesForUser } from "@/lib/api/maintenances/maintenances.services";
import { getManagementAgreementsForUser } from "@/lib/api/management_agreements/management_agreements.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { MaintenancesData } from "../types";
import { toMaintenancesData } from "./maintenances_mapper";

export type UseMaintenancesDataResult = {
  data: MaintenancesData | null;
  isLoading: boolean;
  error: string | null;
};

/** The user's maintenance requests, with each property's management agreement (for the header's contract filter). */
async function loadMaintenances(user: ScopedUser): Promise<MaintenancesData> {
  const [maintenances, agreements] = await Promise.all([
    getMaintenancesForUser(user),
    getManagementAgreementsForUser(user),
  ]);
  return toMaintenancesData(maintenances, agreements, todayIso());
}

/** Maintenance requests of the signed-in user (super admin: all; owner and manager: their properties'). */
export function useMaintenancesData(): UseMaintenancesDataResult {
  return useUserResource(loadMaintenances);
}
