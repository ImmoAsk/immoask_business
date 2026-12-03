import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import {
  CONTRAT_GESTION_STATUT_ACTIF,
  type ManagementAgreementsFilters,
} from "../management_agreements/management_agreements.types";
import { memoByKey, userCacheKey, userIdFieldOf, type ScopedUser } from "../shared/roles";
import { GET_PROPRIETAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY } from "./landlords.queries";
import type { ProprietaireContratItem } from "./landlords.types";

export type * from "./landlords.types";

/**
 * Active management agreements of the signed-in user, with their owner, properties and payouts.
 * - Super admin (role id 1200): every agreement, no user id sent.
 * - Manager: theirs (`gestionnaire_id`). Owner: theirs (`proprietaire_id`).
 * - Delegate: none, as this query has no delegate filter and sending none would list everyone's.
 */
export async function getProprietaireByContratGestionUserID(
  user: ScopedUser,
  options: GraphQLRequestOptions = {},
): Promise<ProprietaireContratItem[]> {
  const field = userIdFieldOf(user);
  if (field === "delegue_gestion_id") return [];
  const data = await graphqlRequest<
    { getContratGestionByKeyWords: ProprietaireContratItem[] | null },
    ManagementAgreementsFilters
  >(
    GET_PROPRIETAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY,
    { statut: CONTRAT_GESTION_STATUT_ACTIF, ...(field ? { [field]: Number(user.id) } : {}) },
    options,
  );
  return data.getContratGestionByKeyWords ?? [];
}

const proprietairesCache = memoByKey<ProprietaireContratItem[]>();

/** `getProprietaireByContratGestionUserID`, shared by every screen (one request per user and role). */
export function getProprietairesForUser(user: ScopedUser): Promise<ProprietaireContratItem[]> {
  return proprietairesCache(userCacheKey(user), () => getProprietaireByContratGestionUserID(user));
}
