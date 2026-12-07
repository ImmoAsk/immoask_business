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
import { GET_INVENTAIRES_BY_USER_QUERY } from "./inventaires.queries";
import type { InventaireItem, InventairesFilters } from "./inventaires.types";

export type * from "./inventaires.types";

/**
 * Inventory items for the signed-in role, every condition, in one request, most recent first.
 * - Super admin (role id 1200): no user id is sent → every item.
 * - Any other role: the given `proprietaire_id` / `gestionnaire_id`.
 */
export async function getInventairesByUser(
  roleId: RoleId,
  { gestionnaire_id, proprietaire_id, statut }: InventairesFilters,
  options: GraphQLRequestOptions = {},
): Promise<InventaireItem[]> {
  const variables = definedVariables({
    statut,
    ...(isSuperAdminRole(roleId) ? {} : { gestionnaire_id, proprietaire_id }),
  });
  const data = await graphqlRequest<{ getInventaireByKeyWords: InventaireItem[] | null }, InventairesFilters>(
    GET_INVENTAIRES_BY_USER_QUERY,
    variables,
    options,
  );
  return data.getInventaireByKeyWords ?? [];
}

const inventairesCache = memoByKey<InventaireItem[]>();

/**
 * The signed-in user's inventory items, shared by every screen.
 * Super admin: all of them. Owner: those of their properties (`proprietaire_id`). Manager: those of the properties
 * they manage (`gestionnaire_id`). Delegate: none, as the query has no delegate filter and sending none would list
 * everyone's.
 */
export function getInventairesForUser(user: ScopedUser): Promise<InventaireItem[]> {
  return inventairesCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field !== null && field !== "gestionnaire_id" && field !== "proprietaire_id") return [];
    return getInventairesByUser(user.role?.id, field ? { [field]: Number(user.id) } : {});
  });
}
