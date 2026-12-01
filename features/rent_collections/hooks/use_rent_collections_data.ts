"use client";

import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { getEncaissementsForUser } from "@/lib/api/rent_collections/rent_collections.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { RentCollectionsData } from "../types";
import { toRentCollectionsData } from "./rent_collections_mapper";

export type UseRentCollectionsDataResult = {
  data: RentCollectionsData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadRentCollections(user: ScopedUser): Promise<RentCollectionsData> {
  return toRentCollectionsData(await getEncaissementsForUser(user), todayIso());
}

/** Payments of the signed-in user (super admin: all; any other role: theirs, by user_id), due and received. */
export function useRentCollectionsData(): UseRentCollectionsDataResult {
  return useUserResource(loadRentCollections);
}
