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
 * - Super admin (role id 1200): `proprietaire_id` is never sent → every entry (the other filters still narrow).
 * - Any other role: the given `proprietaire_id`, and the other filters when given.
 */
export async function getMouvementComptableByUser(
  roleId: RoleId,
  { proprietaire_id, ...filters }: MouvementsComptablesFilters = {},
  options: GraphQLRequestOptions = {},
): Promise<MouvementComptableItem[]> {
  const variables: MouvementsComptablesFilters = definedVariables({
    ...filters,
    proprietaire_id: isSuperAdminRole(roleId) ? undefined : proprietaire_id,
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
 * Super admin: all of them. Owner: their own (`proprietaire_id`).
 * Other roles are not supported yet: they get an error rather than everyone's entries.
 */
export function getMouvementsComptablesForUser(user: ScopedUser): Promise<MouvementComptableItem[]> {
  return mouvementsCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field !== null && field !== "proprietaire_id") {
      throw new Error("pas encore accessible avec votre rôle");
    }
    return getMouvementComptableByUser(user.role?.id, field ? { proprietaire_id: Number(user.id) } : {});
  });
}
