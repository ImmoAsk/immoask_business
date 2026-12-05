import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import {
  CONTRAT_GESTION_STATUT_ACTIF,
  type ManagementAgreementsFilters,
} from "../management_agreements/management_agreements.types";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  userIdFieldOf,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { GET_VERSEMENTS_BY_USER_QUERY } from "./versements.queries";
import type { VersementsContratItem } from "./versements.types";

export type * from "./versements.types";

/**
 * Management agreements with their payouts ("depots_bancaires"), for the signed-in role.
 * - Super admin (role id 1200): only `statut` is sent → every agreement with that status.
 * - Any other role: `statut` + the given `gestionnaire_id` / `proprietaire_id`.
 */
export async function getVersementsByUser(
  roleId: RoleId,
  { statut, gestionnaire_id, proprietaire_id }: ManagementAgreementsFilters,
  options: GraphQLRequestOptions = {},
): Promise<VersementsContratItem[]> {
  const variables: ManagementAgreementsFilters = isSuperAdminRole(roleId)
    ? { statut }
    : { statut, ...definedVariables({ gestionnaire_id, proprietaire_id }) };
  const data = await graphqlRequest<
    { getContratGestionByKeyWords: VersementsContratItem[] | null },
    ManagementAgreementsFilters
  >(GET_VERSEMENTS_BY_USER_QUERY, variables, options);
  return data.getContratGestionByKeyWords ?? [];
}

const versementsCache = memoByKey<VersementsContratItem[]>();

/**
 * The payouts of the signed-in user's active agreements (statut 1), shared by every screen.
 * Super admin: all of them. Manager: by `gestionnaire_id`. Owner: by `proprietaire_id`.
 * A delegate has no filter on this query, so gets none rather than everyone's.
 */
export function getVersementsForUser(user: ScopedUser): Promise<VersementsContratItem[]> {
  return versementsCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field === "delegue_gestion_id") return [];
    return getVersementsByUser(user.role?.id, {
      statut: CONTRAT_GESTION_STATUT_ACTIF,
      ...(field ? { [field]: Number(user.id) } : {}),
    });
  });
}
