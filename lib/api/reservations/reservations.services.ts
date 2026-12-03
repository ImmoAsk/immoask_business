import { graphqlRequestAll, type GraphQLRequestOptions } from "../graphql_client";
import { memoByKey, userCacheKey, userIdFieldOf, type ScopedUser } from "../shared/roles";
import { GET_RESERVATIONS_BY_USER_ID_QUERY } from "./reservations.queries";
import {
  RESERVATION_STATUT_VALUES,
  type ReservationItem,
  type ReservationsFilters,
} from "./reservations.types";

export type * from "./reservations.types";

/** Reservations of every status (the query takes one `statut` at a time), ordered by id. */
async function fetchReservations(
  filters: Omit<ReservationsFilters, "statut">,
  options: GraphQLRequestOptions = {},
): Promise<ReservationItem[]> {
  const results = await graphqlRequestAll<
    { getReservationsByKeyWords: ReservationItem[] | null },
    ReservationsFilters
  >(
    GET_RESERVATIONS_BY_USER_ID_QUERY,
    Object.values(RESERVATION_STATUT_VALUES).map((statut) => ({ statut, ...filters })),
    options,
  );
  return results.flatMap((data) => data.getReservationsByKeyWords ?? []).sort((a, b) => Number(a.id) - Number(b.id));
}

/** Every reservation, no user id sent. Only meant for the super admin (role id 1200). */
export const getReservationsBySuperAdmin = (options?: GraphQLRequestOptions) =>
  fetchReservations({}, options);

/**
 * Reservations of one user (any role but the super admin).
 * With `proprietaire_id` (role "Propriétaire"), the reservations of that owner's properties: it replaces
 * `user_id`, because the backend would require both to match.
 */
export const getReservationsByUserID = (
  user_id: number,
  proprietaire_id?: number | null,
  options?: GraphQLRequestOptions,
) => fetchReservations(proprietaire_id != null ? { proprietaire_id } : { user_id }, options);

const reservationsCache = memoByKey<ReservationItem[]>();

/**
 * The signed-in user's reservations, shared by every screen.
 * Super admin: all of them. Owner: by `proprietaire_id`. Any other role: by `user_id`.
 */
export function getReservationsForUser(user: ScopedUser): Promise<ReservationItem[]> {
  return reservationsCache(userCacheKey(user), () => {
    const field = userIdFieldOf(user);
    if (field === null) return getReservationsBySuperAdmin();
    const id = Number(user.id);
    return getReservationsByUserID(id, field === "proprietaire_id" ? id : null);
  });
}
