import { daysBetween } from "@/lib/utils/dates";
import type { Reservation, ReservationStatus } from "../types";

/** Nights of the stay; 0 when the recorded departure is before the arrival. */
export function stayNights({ arrival, departure }: Pick<Reservation, "arrival" | "departure">) {
  return Math.max(0, daysBetween(arrival, departure));
}

/** Commission as a share of the stay's price, %. */
export function commissionPercent(reservation: Reservation) {
  return reservation.amount === 0 ? 0 : (reservation.commission / reservation.amount) * 100;
}

/** The step the main action moves a reservation to; null once the stay is over. */
export function nextStatus(status: ReservationStatus): ReservationStatus | null {
  return status === "nouvelle" ? "en_cours" : status === "en_cours" ? "effectuee" : null;
}

/** Window for the "Départs à venir" card. */
export const DEPARTURE_WINDOW_DAYS = 7;
