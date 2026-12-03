import { isEndingWithin } from "@/lib/utils/dates";

/** Window for "fin de mandat proche" and the renewals KPI. */
export const MANDATE_END_WINDOW_DAYS = 60;

/** Mandate ends within the window (already ended and open-ended mandates are not "proche"). */
export function isMandateEndingSoon(endDate: string | undefined, asOf: string) {
  return endDate !== undefined && isEndingWithin(endDate, asOf, MANDATE_END_WINDOW_DAYS);
}
