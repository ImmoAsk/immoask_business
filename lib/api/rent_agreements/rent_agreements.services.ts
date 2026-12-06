import { graphqlRequest, graphqlRequestAll, type GraphQLRequestOptions } from "../graphql_client";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  userIdFieldOf,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { getManagementAgreementsForUser } from "../management_agreements/management_agreements.services";
import { GET_RENT_AGREEMENTS_BY_USER_QUERY, rentAgreementsOfAgreementsQuery } from "./rent_agreements.queries";
import {
  CONTRAT_STATUT_VALUES,
  type RentAgreementItem,
  type RentAgreementsFilters,
} from "./rent_agreements.types";

export type * from "./rent_agreements.types";

/**
 * Leases for the signed-in role, of one or several statuses (in one request), ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every lease with that status.
 * - Any other role: `statut` + the given `proprietaire_id` / `locataire_id` / `contrat_gestion_id`.
 */
export async function getContratLocationByUser(
  roleId: RoleId,
  {
    proprietaire_id,
    locataire_id,
    contrat_gestion_id,
  }: Omit<RentAgreementsFilters, "statut">,
  statuts: number[] = Object.values(CONTRAT_STATUT_VALUES),
  options: GraphQLRequestOptions = {},
): Promise<RentAgreementItem[]> {
  const filters = isSuperAdminRole(roleId)
    ? {}
    : definedVariables({ proprietaire_id, locataire_id, contrat_gestion_id });
  const results = await graphqlRequestAll<
    { getContractsByKeyWords: RentAgreementItem[] | null },
    RentAgreementsFilters
  >(GET_RENT_AGREEMENTS_BY_USER_QUERY, statuts.map((statut) => ({ statut, ...filters })), options);
  return results
    .flatMap((data) => data.getContractsByKeyWords ?? [])
    .sort((a, b) => Number(a.id) - Number(b.id));
}

/** Leases of the given management agreements, running and finished, in one request. */
async function getRentAgreementsOfAgreements(
  contratGestionIds: number[],
  options: GraphQLRequestOptions = {},
): Promise<RentAgreementItem[]> {
  if (contratGestionIds.length === 0) return [];
  const data = await graphqlRequest<Record<string, RentAgreementItem[] | null>>(
    rentAgreementsOfAgreementsQuery(contratGestionIds, Object.values(CONTRAT_STATUT_VALUES)),
    undefined,
    options,
  );
  return Object.values(data)
    .flatMap((list) => list ?? [])
    .sort((a, b) => Number(a.id) - Number(b.id));
}

const rentAgreementsCache = memoByKey<RentAgreementItem[]>();

/**
 * The signed-in user's leases, running and finished (statut 1 and 2), shared by every screen.
 * Super admin: every lease. Owner: their leases (`proprietaire_id`). Manager: the leases of the management agreements
 * they manage (`contrat_gestion_id`), as the query has no manager filter.
 * Delegate: none, as sending no filter would list everyone's.
 */
export function getRentAgreementsForUser(
  user: ScopedUser,
): Promise<RentAgreementItem[]> {
  return rentAgreementsCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field === "delegue_gestion_id") return [];
    if (field === "gestionnaire_id") {
      const agreements = await getManagementAgreementsForUser(user);
      return getRentAgreementsOfAgreements(agreements.map(({ id }) => Number(id)));
    }
    return getContratLocationByUser(user.role?.id, field ? { proprietaire_id: Number(user.id) } : {});
  });
}
