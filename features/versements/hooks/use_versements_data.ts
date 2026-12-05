"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import type { ScopedUser } from "@/lib/api/shared/roles";
import { getVersementsForUser } from "@/lib/api/versements/versements.services";
import type { VersementsData } from "../types";
import { toVersementsData } from "./versements_mapper";

export type UseVersementsDataResult = {
  data: VersementsData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadVersements(user: ScopedUser): Promise<VersementsData> {
  return toVersementsData(await getVersementsForUser(user), todayIso());
}

/** Payouts on the signed-in user's agreements (super admin: all; manager and owner: theirs). */
export function useVersementsData(): UseVersementsDataResult {
  return useUserResource(loadVersements);
}
