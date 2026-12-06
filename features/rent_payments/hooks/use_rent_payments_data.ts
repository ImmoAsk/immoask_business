"use client";

import { useUserResource } from "@/features/workspace/hooks/use_user_resource";
import { todayIso } from "@/features/workspace/hooks/workspace_periods";
import { getRentPaymentsForUser } from "@/lib/api/rent_payments/rent_payments.services";
import type { ScopedUser } from "@/lib/api/shared/roles";
import type { RentPaymentsData } from "../types";
import { toRentPaymentsData } from "./rent_payments_mapper";

export type UseRentPaymentsDataResult = {
  data: RentPaymentsData | null;
  isLoading: boolean;
  error: string | null;
};

async function loadRentPayments(user: ScopedUser): Promise<RentPaymentsData> {
  return toRentPaymentsData(await getRentPaymentsForUser(user), todayIso());
}

/** Monthly rents of the signed-in user's leases, paid and due (super admin: every lease; owner: theirs). */
export function useRentPaymentsData(): UseRentPaymentsDataResult {
  return useUserResource(loadRentPayments);
}
