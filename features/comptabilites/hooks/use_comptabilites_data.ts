"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getMouvementsComptablesForUser } from "@/lib/api/comptabilites/comptabilites.services";
import { getManagementAgreementsForUser } from "@/lib/api/management_agreements/management_agreements.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { ComptabilitesData } from "../types";
import { toComptabilitesData } from "./comptabilites_mapper";

export type UseComptabilitesDataResult = {
  data: ComptabilitesData | null;
  isLoading: boolean;
  error: string | null;
};

/** The user's accounting entries; the management agreements tell whose books carry an entry without a lease. */
async function loadComptabilites(user: ScopedUser): Promise<ComptabilitesData> {
  const [mouvements, agreements] = await Promise.all([
    getMouvementsComptablesForUser(user),
    getManagementAgreementsForUser(user),
  ]);
  return toComptabilitesData(mouvements, agreements, todayIso());
}

/** Accounting entries of the signed-in user (super admin: all; owner and manager: their own). */
export function useComptabilitesData(): UseComptabilitesDataResult {
  return useUserResource(loadComptabilites);
}
