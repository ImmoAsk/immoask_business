import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { GET_ENCAISSEMENTS_BY_USER_QUERY } from "./rent_collections.queries";
import {
  ENCAISSEMENT_STATUT_VALUES,
  type EncaissementItem,
  type EncaissementsFilters,
} from "./rent_collections.types";

export type * from "./rent_collections.types";

/**
 * Rent payments ("encaissements") for the signed-in role, ordered by id.
 * - Super admin (role id 1200): `user_id` is never sent → every payment with that status
 *   (`contrat_id` / `contrat_gestion_id` still narrow when given).
 * - Any other role: `statut` + `user_id` (their payments), and `contrat_id` (one tenant's lease) /
 *   `contrat_gestion_id` (one management agreement) when given.
 */
export async function getEncaissementsByUser(
  roleId: RoleId,
  { statut, user_id, contrat_gestion_id, contrat_id }: EncaissementsFilters,
  options: GraphQLRequestOptions = {},
): Promise<EncaissementItem[]> {
  const variables: EncaissementsFilters = {
    statut,
    ...definedVariables({
      user_id: isSuperAdminRole(roleId) ? undefined : user_id,
      contrat_gestion_id,
      contrat_id,
    }),
  };
  const data = await graphqlRequest<
    { getEncaissementsByKeyWords: EncaissementItem[] | null },
    EncaissementsFilters
  >(GET_ENCAISSEMENTS_BY_USER_QUERY, variables, options);
  return data.getEncaissementsByKeyWords ?? [];
}

const encaissementsCache = memoByKey<EncaissementItem[]>();

/**
 * The signed-in user's payments, due and received (every ENCAISSEMENT_STATUT_VALUES), shared by every screen.
 * Super admin: every payment. Any other role: their own (user_id).
 */
export function getEncaissementsForUser(
  user: ScopedUser,
): Promise<EncaissementItem[]> {
  return encaissementsCache(userCacheKey(user), async () => {
    const lists = await Promise.all(
      Object.values(ENCAISSEMENT_STATUT_VALUES).map((statut) =>
        getEncaissementsByUser(user.role?.id, {
          statut,
          user_id: Number(user.id),
        }),
      ),
    );
    return lists.flat().sort((a, b) => Number(a.id) - Number(b.id));
  });
}
