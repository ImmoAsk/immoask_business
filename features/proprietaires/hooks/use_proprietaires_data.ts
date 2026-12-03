"use client";

import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { getProprietairesForUser } from "@/lib/api/landlords/landlords.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { ProprietairesData } from "../types";
import { toProprietairesData } from "./proprietaires_mapper";

export type UseProprietairesDataResult = {
  data: ProprietairesData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadProprietaires(user: ScopedUser): Promise<ProprietairesData> {
  return toProprietairesData(await getProprietairesForUser(user), todayIso());
}

/** Owners of the signed-in user's management contracts (super admin: every owner). */
export function useProprietairesData(): UseProprietairesDataResult {
  return useUserResource(loadProprietaires);
}
