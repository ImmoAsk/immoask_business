import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  userIdFieldOf,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { GET_MOUVEMENT_COMPTABLE_BY_USER_QUERY } from "./comptabilites.queries";
import type { MouvementComptableItem, MouvementsComptablesFilters } from "./comptabilites.types";

export type * from "./comptabilites.types";

/**
 * Accounting entries for the signed-in role, ordered by id.
 * - Super admin (role id 1200): no user id is sent → every entry (the other filters still narrow).
 * - Any other role: the given `proprietaire_id` / `gestionnaire_id`, and the other filters when given.
 */
export async function getMouvementComptableByUser(
  roleId: RoleId,
  { proprietaire_id, gestionnaire_id, ...filters }: MouvementsComptablesFilters = {},
  options: GraphQLRequestOptions = {},
): Promise<MouvementComptableItem[]> {
  const variables: MouvementsComptablesFilters = definedVariables({
    ...filters,
    proprietaire_id: isSuperAdminRole(roleId) ? undefined : proprietaire_id,
    gestionnaire_id: isSuperAdminRole(roleId) ? undefined : gestionnaire_id,
  });
  const data = await graphqlRequest<
    { getMouvementsComptablesByKeyWords: MouvementComptableItem[] | null },
    MouvementsComptablesFilters
  >(GET_MOUVEMENT_COMPTABLE_BY_USER_QUERY, variables, options);
  return data.getMouvementsComptablesByKeyWords ?? [];
}

const mouvementsCache = memoByKey<MouvementComptableItem[]>();

/**
 * The signed-in user's accounting entries, shared by every screen.
 * Super admin: all of them. Owner: their own (`proprietaire_id`). Manager: those they keep (`gestionnaire_id`).
 * Delegate: none, as the query has no delegate filter and sending none would list everyone's.
 */
export function getMouvementsComptablesForUser(user: ScopedUser): Promise<MouvementComptableItem[]> {
  return mouvementsCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field === "delegue_gestion_id") return [];
    return getMouvementComptableByUser(user.role?.id, field ? { [field]: Number(user.id) } : {});
  });
}
