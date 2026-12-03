import { graphqlRequest, type GraphQLRequestOptions } from "../graphql_client";
import { getManagementAgreementsForUser } from "../management_agreements/management_agreements.services";
import { CONTRAT_STATUT_VALUES, type RentAgreementsFilters } from "../rent_agreements/rent_agreements.types";
import { userIdFieldOf, type ScopedUser } from "../shared/roles";
import { GET_LOCATAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY, locatairesOfAgreementsQuery } from "./locataires.queries";
import type { LocataireContratItem } from "./locataires.types";

export type * from "./locataires.types";

/**
 * Running leases of the signed-in user, with their tenant.
 * - Super admin (role id 1200): every lease, no id sent.
 * - Owner: theirs (`proprietaire_id`).
 * - Manager: those of each management agreement they manage (`contrat_gestion_id`).
 * - Delegate: none, as neither query has a delegate filter and sending none would list everyone's.
 */
export async function getLocataireByContratGestionUserID(
  user: ScopedUser,
  options: GraphQLRequestOptions = {},
): Promise<LocataireContratItem[]> {
  const request = async (filters: Omit<RentAgreementsFilters, "statut">) => {
    const data = await graphqlRequest<
      { getContractsByKeyWords: LocataireContratItem[] | null },
      RentAgreementsFilters
    >(GET_LOCATAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY, { statut: CONTRAT_STATUT_VALUES.EnCours, ...filters }, options);
    return data.getContractsByKeyWords ?? [];
  };

  const field = userIdFieldOf(user);
  if (field === null) return request({});
  if (field === "proprietaire_id") return request({ proprietaire_id: Number(user.id) });
  if (field === "delegue_gestion_id") return [];

  const agreements = await getManagementAgreementsForUser(user);
  if (agreements.length === 0) return [];
  const data = await graphqlRequest<Record<string, LocataireContratItem[] | null>>(
    locatairesOfAgreementsQuery(
      agreements.map(({ id }) => Number(id)),
      CONTRAT_STATUT_VALUES.EnCours,
    ),
    undefined,
    options,
  );
  return Object.values(data).flatMap((list) => list ?? []);
}
