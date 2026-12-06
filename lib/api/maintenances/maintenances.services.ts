import { graphqlRequestAll, type GraphQLRequestOptions } from "../graphql_client";
import {
  definedVariables,
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  userIdFieldOf,
  type RoleId,
  type ScopedUser,
} from "../shared/roles";
import { GET_MAINTENANCES_BY_USER_QUERY } from "./maintenances.queries";
import {
  MAINTENANCE_STATUT_VALUES,
  type MaintenanceItem,
  type MaintenancesFilters,
} from "./maintenances.types";

export type * from "./maintenances.types";

/**
 * Maintenance requests for the signed-in role, of every status (the query takes one `statut` at a time), ordered by id.
 * - Super admin (role id 1200): no user id is sent → every request.
 * - Any other role: the given `proprietaire_id` / `gestionnaire_id` / `user_id`.
 */
export async function getMaintenancesByUser(
  roleId: RoleId,
  { user_id, proprietaire_id, gestionnaire_id }: Omit<MaintenancesFilters, "statut">,
  options: GraphQLRequestOptions = {},
): Promise<MaintenanceItem[]> {
  const filters = isSuperAdminRole(roleId) ? {} : definedVariables({ user_id, proprietaire_id, gestionnaire_id });
  const results = await graphqlRequestAll<
    { getMaintenancesByKeyWords: MaintenanceItem[] | null },
    MaintenancesFilters
  >(
    GET_MAINTENANCES_BY_USER_QUERY,
    Object.values(MAINTENANCE_STATUT_VALUES).map((statut) => ({ statut, ...filters })),
    options,
  );
  return results.flatMap((data) => data.getMaintenancesByKeyWords ?? []).sort((a, b) => Number(a.id) - Number(b.id));
}

const maintenancesCache = memoByKey<MaintenanceItem[]>();

/**
 * The signed-in user's maintenance requests, shared by every screen.
 * Super admin: all of them. Owner: those on their properties (`proprietaire_id`). Manager: those on the properties
 * they manage (`gestionnaire_id`). Delegate: none, as the query has no delegate filter and sending none would list
 * everyone's.
 */
export function getMaintenancesForUser(user: ScopedUser): Promise<MaintenanceItem[]> {
  return maintenancesCache(userCacheKey(user), async () => {
    const field = userIdFieldOf(user);
    if (field === "delegue_gestion_id") return [];
    return getMaintenancesByUser(user.role?.id, field ? { [field]: Number(user.id) } : {});
  });
}
