"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getInventairesForUser } from "@/lib/api/inventaires/inventaires.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { EtatLieuxData } from "../types";
import { toEtatLieuxData } from "./etat_lieux_mapper";

export type UseEtatLieuxDataResult = {
  data: EtatLieuxData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadEtatLieux(user: ScopedUser): Promise<EtatLieuxData> {
  return toEtatLieuxData(await getInventairesForUser(user), todayIso());
}

/** Move-in and move-out inventories of the signed-in user (super admin: all; owner and manager: their properties'). */
export function useEtatLieuxData(): UseEtatLieuxDataResult {
  return useUserResource(loadEtatLieux);
}
