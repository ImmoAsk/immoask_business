import { graphqlRequestAll, type GraphQLRequestOptions } from "../graphql_client";
import { getEncaissementsForUser, getEncaissementsOfLeases } from "../rent_collections/rent_collections.services";
import {
  ENCAISSEMENT_STATUT_VALUES,
  TYPE_ENCAISSEMENT_VALUES,
  type EncaissementItem,
} from "../rent_collections/rent_collections.types";
import { memoByKey, userCacheKey, userIdFieldOf, type ScopedUser } from "../shared/roles";
import { GET_RENT_PAYMENTS_BY_ADMIN_QUERY, GET_RENT_PAYMENTS_BY_OWNER_QUERY } from "./rent_payments.queries";
import {
  RENT_PAYMENT_STATUS_VALUES,
  type RentPaymentItem,
  type RentPaymentWithEncaissements,
  type RentPaymentStatusValue,
} from "./rent_payments.types";

export type * from "./rent_payments.types";

const ALL_STATUSES = Object.values(RENT_PAYMENT_STATUS_VALUES);

/** Monthly rents of every lease, for each of `statuses` (in one request). Super admin only. */
export async function getRentPaymentsByAdmin(
  statuses: RentPaymentStatusValue[] = ALL_STATUSES,
  options: GraphQLRequestOptions = {},
): Promise<RentPaymentItem[]> {
  const results = await graphqlRequestAll<
    { getRentPaymentsByAdmin: RentPaymentItem[] | null },
    { status: RentPaymentStatusValue }
  >(GET_RENT_PAYMENTS_BY_ADMIN_QUERY, statuses.map((status) => ({ status })), options);
  return results.flatMap((data) => data.getRentPaymentsByAdmin ?? []);
}

/** Monthly rents of one owner's leases, for each of `statuses` (in one request). */
export async function getRentPaymentsByOwner(
  proprietaireId: string | number,
  statuses: RentPaymentStatusValue[] = ALL_STATUSES,
  options: GraphQLRequestOptions = {},
): Promise<RentPaymentItem[]> {
  const results = await graphqlRequestAll<
    { getRentPaymentsByOwner: RentPaymentItem[] | null },
    { proprietaire_id: string; status: RentPaymentStatusValue }
  >(
    GET_RENT_PAYMENTS_BY_OWNER_QUERY,
    statuses.map((status) => ({ proprietaire_id: String(proprietaireId), status })),
    options,
  );
  return results.flatMap((data) => data.getRentPaymentsByOwner ?? []);
}

const RENT_TYPES: number[] = [TYPE_ENCAISSEMENT_VALUES.LoyerAncien, TYPE_ENCAISSEMENT_VALUES.Loyer];

/** Attaches to each month the rent payments received on its lease for that month (`periode_couverte`). */
function withEncaissements(rents: RentPaymentItem[], encaissements: EncaissementItem[]): RentPaymentWithEncaissements[] {
  const byMonth = new Map<string, EncaissementItem[]>();
  for (const item of encaissements) {
    if (item.statut !== ENCAISSEMENT_STATUT_VALUES.Encaisse || !RENT_TYPES.includes(item.type_encaissement ?? 0)) continue;
    const key = `${item.contrat.id}:${item.periode_couverte.slice(0, 7)}`;
    byMonth.set(key, [...(byMonth.get(key) ?? []), item]);
  }
  return rents.map((rent) => ({
    ...rent,
    encaissements: (byMonth.get(`${rent.contrat.id}:${rent.due_date.slice(0, 7)}`) ?? []).sort(
      (a, b) => Number(a.id) - Number(b.id),
    ),
  }));
}

const rentPaymentsCache = memoByKey<RentPaymentWithEncaissements[]>();

/**
 * The signed-in user's monthly rents, paid and due, with the payments received for each, shared by every screen.
 * Super admin: every lease's, with every payment (shared with the Encaissements screen). Owner: their leases'
 * (`proprietaire_id`), with those leases' payments. Two requests either way.
 * The API has no query for the other roles yet: they get an error rather than everyone's rents.
 */
export function getRentPaymentsForUser(user: ScopedUser): Promise<RentPaymentWithEncaissements[]> {
  return rentPaymentsCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field === null) {
      const [rents, encaissements] = await Promise.all([getRentPaymentsByAdmin(), getEncaissementsForUser(user)]);
      return withEncaissements(rents, encaissements);
    }
    if (field === "proprietaire_id") {
      const rents = await getRentPaymentsByOwner(user.id);
      const leaseIds = [...new Set(rents.map((rent) => Number(rent.contrat.id)))];
      return withEncaissements(rents, await getEncaissementsOfLeases(leaseIds));
    }
    throw new Error("pas encore accessibles avec votre rôle");
  });
}
