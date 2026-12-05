import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import { getManagementAgreementsForUser } from "../management_agreements/management_agreements.services";
import { CONTRAT_STATUT_VALUES } from "../rent_agreements/rent_agreements.types";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  userIdFieldOf,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import {
  GET_LOCATAIRE_CAUTIONS_BY_USER_QUERY,
  locataireCautionsOfAgreementsQuery,
} from "./cautions.queries";
import type { LocataireCautionItem, LocataireCautionsFilters } from "./cautions.types";

export type * from "./cautions.types";

/**
 * Leases with their tenant's deposit, for the signed-in role, ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every lease with that status.
 * - Owner: `statut` + `proprietaire_id`.
 * - Manager: `statut` + each `contrat_gestion_id` they manage (the query has no `gestionnaire_id`), in one request.
 * `locataire_id` narrows further when given.
 */
export async function getLocataireCautionsByUser(
  roleId: RoleId,
  { statut, proprietaire_id, locataire_id, contrat_gestion_id, contrat_gestion_ids }: LocataireCautionsFilters & {
    /** A manager's agreements: one aliased query per agreement. */
    contrat_gestion_ids?: number[];
  },
  options: GraphQLRequestOptions = {},
): Promise<LocataireCautionItem[]> {
  if (!isSuperAdminRole(roleId) && contrat_gestion_ids) {
    if (contrat_gestion_ids.length === 0) return [];
    const data = await graphqlRequest<Record<string, LocataireCautionItem[] | null>>(
      locataireCautionsOfAgreementsQuery(contrat_gestion_ids, statut),
      undefined,
      options,
    );
    return Object.values(data)
      .flatMap((list) => list ?? [])
      .sort((a, b) => Number(a.id) - Number(b.id));
  }
  const variables: LocataireCautionsFilters = isSuperAdminRole(roleId)
    ? { statut }
    : { statut, ...definedVariables({ proprietaire_id, locataire_id, contrat_gestion_id }) };
  const data = await graphqlRequest<
    { getContractsByKeyWords: LocataireCautionItem[] | null },
    LocataireCautionsFilters
  >(GET_LOCATAIRE_CAUTIONS_BY_USER_QUERY, variables, options);
  return data.getContractsByKeyWords ?? [];
}

const cautionsCache = memoByKey<LocataireCautionItem[]>();

/**
 * Deposits of the signed-in user's running leases (statut 1): a finished lease's deposit is no longer held.
 * Super admin: every lease. Owner: by `proprietaire_id`. Manager: the leases of the agreements they manage.
 * A delegate has no filter on this query, so gets none rather than everyone's.
 */
export function getLocataireCautionsForUser(user: ScopedUser): Promise<LocataireCautionItem[]> {
  return cautionsCache(userCacheKey(user), async () => {
    const statut = CONTRAT_STATUT_VALUES.EnCours;
    const field = userIdFieldOf(user);
    if (field === null) return getLocataireCautionsByUser(user.role?.id, { statut });
    if (field === "proprietaire_id") {
      return getLocataireCautionsByUser(user.role?.id, { statut, proprietaire_id: Number(user.id) });
    }
    if (field === "delegue_gestion_id") return [];
    const agreements = await getManagementAgreementsForUser(user);
    return getLocataireCautionsByUser(user.role?.id, {
      statut,
      contrat_gestion_ids: agreements.map(({ id }) => Number(id)),
    });
  });
}
