import { graphqlRequest, graphqlRequestAll, type GraphQLRequestOptions } from "../graphql_client";
import { getRentAgreementsForUser } from "../rent_agreements/rent_agreements.services";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { encaissementsOfLeasesQuery, GET_ENCAISSEMENTS_BY_USER_QUERY } from "./rent_collections.queries";
import {
  ENCAISSEMENT_STATUT_VALUES,
  type EncaissementItem,
  type EncaissementsFilters,
} from "./rent_collections.types";

export type * from "./rent_collections.types";

/**
 * Rent payments ("encaissements") for the signed-in role, of one or several statuses (in one request).
 * - Super admin (role id 1200): `user_id` is never sent → every payment with that status
 *   (`contrat_id` / `contrat_gestion_id` still narrow when given).
 * - Any other role: `user_id` (the payments they recorded, as `encaisseur`), and `contrat_id` (one tenant's lease) /
 *   `contrat_gestion_id` (one management agreement) when given.
 */
export async function getEncaissementsByUser(
  roleId: RoleId,
  { user_id, contrat_gestion_id, contrat_id }: Omit<EncaissementsFilters, "statut">,
  statuts: number[] = Object.values(ENCAISSEMENT_STATUT_VALUES),
  options: GraphQLRequestOptions = {},
): Promise<EncaissementItem[]> {
  const filters = definedVariables({
    user_id: isSuperAdminRole(roleId) ? undefined : user_id,
    contrat_gestion_id,
    contrat_id,
  });
  const results = await graphqlRequestAll<
    { getEncaissementsByKeyWords: EncaissementItem[] | null },
    EncaissementsFilters
  >(GET_ENCAISSEMENTS_BY_USER_QUERY, statuts.map((statut) => ({ statut, ...filters })), options);
  return results
    .flatMap((data) => data.getEncaissementsByKeyWords ?? [])
    .sort((a, b) => Number(a.id) - Number(b.id));
}

/** Leases whose payments are asked for in one request. */
const LEASES_PER_REQUEST = 25;

/** Payments of the given leases (`contrat_id`), every status. */
export async function getEncaissementsOfLeases(
  contratIds: number[],
  options: GraphQLRequestOptions = {},
): Promise<EncaissementItem[]> {
  const items: EncaissementItem[] = [];
  for (let start = 0; start < contratIds.length; start += LEASES_PER_REQUEST) {
    const data = await graphqlRequest<Record<string, EncaissementItem[] | null>>(
      encaissementsOfLeasesQuery(
        contratIds.slice(start, start + LEASES_PER_REQUEST),
        Object.values(ENCAISSEMENT_STATUT_VALUES),
      ),
      undefined,
      options,
    );
    items.push(...Object.values(data).flatMap((list) => list ?? []));
  }
  return items;
}

const encaissementsCache = memoByKey<EncaissementItem[]>();

/**
 * The signed-in user's payments, due and received (every ENCAISSEMENT_STATUT_VALUES), shared by every screen.
 * - Super admin: every payment (`statut` only).
 * - Owner, manager: the payments of their leases, running and finished (`getRentAgreementsForUser`), asked lease by
 *   lease (`contrat_id`). The query's `user_id` is the person who recorded the payment (`encaisseur`), not the owner or
 *   the manager, so it is not used.
 * - Delegate: none.
 */
export function getEncaissementsForUser(
  user: ScopedUser,
): Promise<EncaissementItem[]> {
  return encaissementsCache(userCacheKey(user), async () => {
    if (isSuperAdminRole(user.role?.id)) return getEncaissementsByUser(user.role?.id, {});
    const leases = await getRentAgreementsForUser(user);
    const items = await getEncaissementsOfLeases(leases.map((lease) => Number(lease.id)));
    return items.sort((a, b) => Number(a.id) - Number(b.id));
  });
}
