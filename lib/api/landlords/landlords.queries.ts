/**
 * Owners through their management agreements ("contrats de gestion"), ordered by id: properties covered, payouts
 * ("depots_bancaires") and leases.
 * - Super admin (role id 1200): only `statut` is sent → every owner.
 * - Other roles: `statut` + `gestionnaire_id` or `proprietaire_id`.
 * A user-id variable left out of the request is not applied as a filter.
 */
export const GET_PROPRIETAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY = `
  query GetProprietaireByContratGestionUserID($statut: Int!, $gestionnaire_id: Int, $proprietaire_id: Int) {
    getContratGestionByKeyWords(statut: $statut, gestionnaire_id: $gestionnaire_id, proprietaire_id: $proprietaire_id) {
      id
      numero_contrat
      taux_gestion
      montant_fixe
      date_debut
      date_fin
      proprietaire {
        id
        name
        email
        phone
        adresse
      }
      depots_bancaires {
        id
        montant
        devise
        date_depot
        moyen_depot
        statut
      }
      contrats_location {
        id
        montant_final
        statut
      }
      proprietes {
        id
        date_retrait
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
      }
    }
  }
`;
