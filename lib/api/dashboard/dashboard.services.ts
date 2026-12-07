import { getInventairesForUser } from "../inventaires/inventaires.services";
import { getMaintenancesForUser } from "../maintenances/maintenances.services";
import { getManagementAgreementsForUser } from "../management_agreements/management_agreements.services";
import { getRentAgreementsForUser } from "../rent_agreements/rent_agreements.services";
import { getEncaissementsForUser } from "../rent_collections/rent_collections.services";
import type { ScopedUser } from "../shared/roles";
import { getVersementsForUser } from "../versements/versements.services";
import type { DashboardSources } from "./dashboard.types";

export type * from "./dashboard.types";

/**
 * What the dashboard is computed from, scoped by the signed-in role. Every list is shared with its own screen (same
 * request, same cache), so opening the dashboard first makes those screens instant, and the other way round.
 */
export async function getDashboardSourcesForUser(user: ScopedUser): Promise<DashboardSources> {
  const [agreements, leases, encaissements, versements, maintenances, inventaires] = await Promise.all([
    getManagementAgreementsForUser(user),
    getRentAgreementsForUser(user),
    getEncaissementsForUser(user),
    getVersementsForUser(user),
    // A maintenance error must not take the whole dashboard down: the reminder then shows nothing.
    getMaintenancesForUser(user).catch(() => []),
    // Same for the inventories: the "États des lieux" reminder then shows none.
    getInventairesForUser(user).catch(() => []),
  ]);
  return { agreements, leases, encaissements, versements, maintenances, inventaires };
}
