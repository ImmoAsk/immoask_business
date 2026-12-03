import type { GraphQLRequestOptions } from "../graphql_client";
import { getLocataireByContratGestionUserID } from "../locataires/locataires.services";
import type { LocataireContratItem } from "../locataires/locataires.types";
import { getEncaissementsForUser, getEncaissementsOfLeases } from "../rent_collections/rent_collections.services";
import {
  ENCAISSEMENT_STATUT_VALUES,
  type EncaissementItem,
} from "../rent_collections/rent_collections.types";
import {
  isSuperAdminRole,
  memoByKey,
  userCacheKey,
  type ScopedUser,
} from "../shared/roles";
import type { LocataireItem } from "./tenants.types";

export type * from "./tenants.types";

/** Keeps each tenant's latest lease, by `date_debut` (then by id). */
function latestLeasePerTenant(leases: LocataireContratItem[]) {
  const byTenant = new Map<string, LocataireContratItem & { locataire: NonNullable<LocataireContratItem["locataire"]> }>();
  for (const lease of leases) {
    const tenant = lease.locataire;
    if (!tenant) continue;
    const kept = byTenant.get(tenant.id);
    const newer =
      !kept ||
      lease.date_debut > kept.date_debut ||
      (lease.date_debut === kept.date_debut && Number(lease.id) > Number(kept.id));
    if (newer) byTenant.set(tenant.id, { ...lease, locataire: tenant });
  }
  return [...byTenant.values()];
}

/**
 * Payments per lease id, every status, oldest first.
 * - Super admin: every payment (one request per status, shared with the Encaissements screen), grouped by lease.
 * - Any other role: the payments of these leases only.
 */
async function encaissementsByLease(
  user: ScopedUser,
  leaseIds: string[],
  options: GraphQLRequestOptions,
): Promise<Map<string, EncaissementItem[]>> {
  const byLease = new Map<string, EncaissementItem[]>(leaseIds.map((id) => [id, []]));
  const items = isSuperAdminRole(user.role?.id)
    ? await getEncaissementsForUser(user)
    : await getEncaissementsOfLeases(leaseIds.map(Number), options);
  for (const item of items) byLease.get(item.contrat.id)?.push(item);
  for (const list of byLease.values()) list.sort((a, b) => Number(a.id) - Number(b.id));
  return byLease;
}

const receivedOn = (item: EncaissementItem) =>
  (item.date_encaissement ?? item.date_paiement).slice(0, 10);

/**
 * Tenants of the signed-in user, one row per tenant (their latest running lease by `date_debut`), from
 * `getLocataireByContratGestionUserID` (which applies the role), with each lease's payments.
 */
export async function getLocataireByUser(
  user: ScopedUser,
  options: GraphQLRequestOptions = {},
): Promise<LocataireItem[]> {
  const leases = await getLocataireByContratGestionUserID(user, options);
  const latest = latestLeasePerTenant(leases);
  const payments = await encaissementsByLease(user, latest.map((contrat) => contrat.id), options);
  return latest.map((contrat) => {
    const encaissements = payments.get(contrat.id) ?? [];
    const receipts = encaissements.filter(
      (item) => item.statut === ENCAISSEMENT_STATUT_VALUES.Encaisse && item.recu?.trim(),
    );
    const dernier_recu = receipts.reduce<EncaissementItem | null>(
      (last, item) =>
        !last ||
        receivedOn(item) > receivedOn(last) ||
        (receivedOn(item) === receivedOn(last) && Number(item.id) > Number(last.id))
          ? item
          : last,
      null,
    );
    return {
      locataire: contrat.locataire,
      contrat,
      date_debut: contrat.date_debut,
      encaissements,
      dernier_recu,
    };
  });
}

const locatairesCache = memoByKey<LocataireItem[]>();

/** `getLocataireByUser`, shared by every screen (one request set per user and role). */
export function getLocatairesForUser(user: ScopedUser): Promise<LocataireItem[]> {
  return locatairesCache(userCacheKey(user), () => getLocataireByUser(user));
}
