const CAUTION_CONTRAT_FIELDS = `
  id
  date_debut
  date_fin
  montant_final
  caution
  statut
  locataire {
    id
    name
  }
  propriete {
    id
    titre
    nuo
    caution_avance
    categorie_propriete {
      id
      denomination
    }
    quartier {
      id
      denomination
    }
    ville {
      id
      denomination
    }
  }
  contrat_gestion {
    id
    numero_contrat
  }
`;

/**
 * Tenants' security deposits, through their leases ("contrats de location"), ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every lease with that status.
 * - Owner: `statut` + `proprietaire_id`. Manager: see `locataireCautionsOfAgreementsQuery`.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_LOCATAIRE_CAUTIONS_BY_USER_QUERY = `
  query GetLocataireCautionsByUser($statut: Int!, $locataire_id: Int, $contrat_gestion_id: Int, $proprietaire_id: Int) {
    getContractsByKeyWords(
      statut: $statut
      locataire_id: $locataire_id
      contrat_gestion_id: $contrat_gestion_id
      proprietaire_id: $proprietaire_id
      orderBy: [{ column: ID, order: ASC }]
    ) {${CAUTION_CONTRAT_FIELDS}}
  }
`;

/**
 * The same for each management agreement of a manager, in one request: `getContractsByKeyWords` has no
 * `gestionnaire_id` filter and takes a single `contrat_gestion_id`, and the API limits the number of requests (HTTP 429).
 */
export const locataireCautionsOfAgreementsQuery = (contratGestionIds: number[], statut: number) => `
  query GetLocataireCautionsByUser {
    ${contratGestionIds
      .map((id) => `g${id}: getContractsByKeyWords(statut: ${statut}, contrat_gestion_id: ${id}, orderBy: [{ column: ID, order: ASC }]) { ...CautionContratFields }`)
      .join("\n    ")}
  }
  fragment CautionContratFields on Contrat {${CAUTION_CONTRAT_FIELDS}}
`;
