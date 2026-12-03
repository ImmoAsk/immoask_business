"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getManagementAgreementsForUser } from "@/lib/api/management_agreements/management_agreements.services";
import { getReservationsForUser } from "@/lib/api/reservations/reservations.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { ReservationsData } from "../types";
import { toReservationsData } from "./reservations_mapper";

export type UseReservationsDataResult = {
  data: ReservationsData | null;
  isLoading: boolean;
  error: string | null;
};

/** The user's reservations, with each property's management agreement (manager and commission). */
async function loadReservations(user: ScopedUser): Promise<ReservationsData> {
  const [reservations, agreements] = await Promise.all([
    getReservationsForUser(user),
    getManagementAgreementsForUser(user),
  ]);
  return toReservationsData(reservations, agreements, todayIso());
}

/** Reservations of the signed-in user (super admin: all; owner: their properties'; any other role: by user_id). */
export function useReservationsData(): UseReservationsDataResult {
  return useUserResource(loadReservations);
}
