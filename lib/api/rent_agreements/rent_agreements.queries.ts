const RENT_AGREEMENT_FIELDS = `
  id
  date_debut
  date_fin
  montant_final
  type_contrat
  statut
  caution
  propriete {
    id
    titre
    nuo
    usage
    cout_mensuel
    caution_avance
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
  proprietaire {
    id
    name
    email
    phone
    avatar
  }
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
    observation
    proprietaire {
      id
      name
    }
    gestionnaire {
      id
      name
    }
  }
`;

/**
 * Leases ("contrats de location") by status, ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every lease with that status.
 * - Owner: `statut` + `proprietaire_id`; `locataire_id` / `contrat_gestion_id` narrow further when given.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_RENT_AGREEMENTS_BY_USER_QUERY = `
  query GetContratLocationByUser($statut: Int!, $locataire_id: Int, $contrat_gestion_id: Int, $proprietaire_id: Int) {
    getContractsByKeyWords(
      statut: $statut
      locataire_id: $locataire_id
      contrat_gestion_id: $contrat_gestion_id
      proprietaire_id: $proprietaire_id
    ) {${RENT_AGREEMENT_FIELDS}}
  }
`;

/**
 * The same leases for several management agreements and statuses in one request: one aliased `getContractsByKeyWords`
 * per pair. The query has no manager filter and takes a single `contrat_gestion_id`.
 */
export const rentAgreementsOfAgreementsQuery = (contratGestionIds: number[], statuts: number[]) => `
  query GetContratLocationOfAgreements {
    ${contratGestionIds
      .flatMap((id) =>
        statuts.map(
          (statut) =>
            `g${id}_${statut}: getContractsByKeyWords(statut: ${statut}, contrat_gestion_id: ${id}) { ...RentAgreementFields }`,
        ),
      )
      .join("\n    ")}
  }
  fragment RentAgreementFields on Contrat {${RENT_AGREEMENT_FIELDS}}
`;
