"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getLocataireCautionsForUser } from "@/lib/api/cautions/cautions.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { CautionsData } from "../types";
import { toCautionsData } from "./cautions_mapper";

export type UseCautionsDataResult = {
  data: CautionsData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadCautions(user: ScopedUser): Promise<CautionsData> {
  return toCautionsData(await getLocataireCautionsForUser(user), todayIso());
}

/** Tenants' deposits on the signed-in user's running leases (super admin: all; owner and manager: theirs). */
export function useCautionsData(): UseCautionsDataResult {
  return useUserResource(loadCautions);
}
