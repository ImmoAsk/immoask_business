"use client";

import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import type { ScopedUser } from "@/lib/api/shared/roles";
import { getLocatairesForUser } from "@/lib/api/tenants/tenants.services";
import type { LocatairesData } from "../types";
import { toLocatairesData } from "./locataires_mapper";

export type UseLocatairesDataResult = {
  data: LocatairesData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadLocataires(user: ScopedUser): Promise<LocatairesData> {
  return toLocatairesData(await getLocatairesForUser(user), todayIso());
}

/** Tenants of the signed-in user's running leases (super admin: every tenant). */
export function useLocatairesData(): UseLocatairesDataResult {
  return useUserResource(loadLocataires);
}
