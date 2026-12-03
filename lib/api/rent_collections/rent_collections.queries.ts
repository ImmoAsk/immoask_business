const CONTRAT_GESTION_FIELDS = `
  id
  numero_contrat
  observation
  mode_renumeration
  taux_gestion
  montant_fixe
  proprietaire {
    id
    name
  }
  gestionnaire {
    id
    name
  }
`;

const ENCAISSEMENT_FIELDS = `
  id
  date_encaissement
  date_paiement
  observation
  recu
  type_encaissement
  statut
  periode_couverte
  montant_final
  encaisseur {
    id
    name
  }
  contrat {
    id
    date_debut
    date_fin
    montant_final
    statut
    propriete {
      id
      titre
      nuo
      usage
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
    locataire {
      id
      name
      email
      phone
      avatar
    }
    proprietaire {
      id
      name
    }
    contrat_gestion {${CONTRAT_GESTION_FIELDS}}
  }
  contrat_gestion {${CONTRAT_GESTION_FIELDS}}
`;

/**
 * Rent payments ("encaissements") by status, ordered by id.
 * - Super admin (role id 1200): `user_id` is not sent → every payment with that status.
 * - Any other role: `statut` + `user_id`; `contrat_id` (tenant's lease) / `contrat_gestion_id` narrow further when given.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_ENCAISSEMENTS_BY_USER_QUERY = `
  query GetEncaissementsByUser($statut: Int!, $user_id: Int, $contrat_gestion_id: Int, $contrat_id: Int) {
    getEncaissementsByKeyWords(
      statut: $statut
      user_id: $user_id
      contrat_gestion_id: $contrat_gestion_id
      contrat_id: $contrat_id
    ) {${ENCAISSEMENT_FIELDS}}
  }
`;

/**
 * Payments of several leases in one request, for each status: one aliased `getEncaissementsByKeyWords` per pair,
 * as the query takes a single `contrat_id` and the API limits the number of requests (HTTP 429).
 */
export const encaissementsOfLeasesQuery = (contratIds: number[], statuts: number[]) => `
  query GetEncaissementsOfLeases {
    ${contratIds
      .flatMap((id) =>
        statuts.map(
          (statut) =>
            `c${id}_${statut}: getEncaissementsByKeyWords(statut: ${statut}, contrat_id: ${id}) { ...EncaissementFields }`,
        ),
      )
      .join("\n    ")}
  }
  fragment EncaissementFields on Encaissement {${ENCAISSEMENT_FIELDS}}
`;
