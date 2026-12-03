// Reservations (short stays) of properties.
import type { User } from "../accounts/accounts.types";
import type { Categorie_propriete, Propriete } from "../properties/properties.types";
import type { ID, Quartier } from "../shared/shared.types";

/**
 * A booking of a property. `client` is set when the guest has an account;
 * otherwise the `*_reservateur` fields describe the person who booked.
 */
export type Reservation = {
  id: ID;
  date_arrive: string;
  date_depart: string;
  propriete: Propriete;
  client: User | null;
  pickup_place: string | null;
  email_reservateur: string | null;
  phone_reservateur: string | null;
  fullname_reservateur: string | null;
  proprietaire: User | null;
  statut: number | null;
  /** Number of adults. */
  adulte: number | null;
  /** Number of children. */
  enfant: number | null;
};

// ─── Query results ─────────────────────────────────────────────────────────

/**
 * `Reservation.statut` values: 0 = new (to confirm), 1 = stay in progress, 2 = stay completed.
 * Only the statuses listed here are requested.
 */
export const RESERVATION_STATUT_VALUES = { Nouvelle: 0, EnCours: 1, Effectuee: 2 } as const;

/** The fields selected by GET_RESERVATIONS_BY_USER_ID_QUERY. */
export type ReservationItem = Pick<
  Reservation,
  | "id"
  | "date_arrive"
  | "date_depart"
  | "pickup_place"
  | "email_reservateur"
  | "phone_reservateur"
  | "fullname_reservateur"
  | "statut"
  | "adulte"
  | "enfant"
> & {
  client: Pick<User, "id" | "name" | "email" | "phone" | "avatar"> | null;
  proprietaire: Pick<User, "id" | "name"> | null;
  propriete: Pick<Propriete, "id" | "titre" | "nuo" | "nuitee"> & {
    categorie_propriete: Pick<Categorie_propriete, "id" | "denomination"> | null;
    quartier: Pick<Quartier, "id" | "denomination"> | null;
  };
};

/** Variables of `getReservationsByKeyWords`: `statut` is required, no user id is sent for the super admin. */
export type ReservationsFilters = {
  statut: number;
  user_id?: number;
  proprietaire_id?: number;
};
