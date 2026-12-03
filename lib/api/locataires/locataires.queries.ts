const LOCATAIRE_CONTRAT_FIELDS = `
  id
  date_debut
  date_fin
  montant_final
  statut
  locataire {
    id
    name
    email
    phone
    avatar
  }
  contrat_gestion {
    id
    numero_contrat
  }
  propriete {
    id
    titre
    nuo
    usage
    lat_propriete
    long_propriete
    visuels {
      id
      url
      uri
      position
      est_image
    }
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
`;

/**
 * Tenants through their leases ("contrats de location") by status, ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every lease with that status.
 * - Owner: `statut` + `proprietaire_id`. Manager: see `locatairesOfAgreementsQuery`.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_LOCATAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY = `
  query GetLocataireByContratGestionUserID($statut: Int!, $locataire_id: Int, $contrat_gestion_id: Int, $proprietaire_id: Int) {
    getContractsByKeyWords(
      statut: $statut
      locataire_id: $locataire_id
      contrat_gestion_id: $contrat_gestion_id
      proprietaire_id: $proprietaire_id
    ) {${LOCATAIRE_CONTRAT_FIELDS}}
  }
`;

/**
 * The same for several management agreements in one request: `getContractsByKeyWords` has no manager filter and takes
 * a single `contrat_gestion_id`, and the API limits the number of requests (HTTP 429).
 */
export const locatairesOfAgreementsQuery = (contratGestionIds: number[], statut: number) => `
  query GetLocataireByContratGestionUserID {
    ${contratGestionIds
      .map((id) => `g${id}: getContractsByKeyWords(statut: ${statut}, contrat_gestion_id: ${id}) { ...LocataireContratFields }`)
      .join("\n    ")}
  }
  fragment LocataireContratFields on Contrat {${LOCATAIRE_CONTRAT_FIELDS}}
`;
