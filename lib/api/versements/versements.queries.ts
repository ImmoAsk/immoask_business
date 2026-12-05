/**
 * Payouts to owners ("depots_bancaires"), through their management agreements, ordered by agreement.
 * - Super admin (role id 1200): only `statut` is sent → every agreement's payouts.
 * - Manager: `statut` + `gestionnaire_id`. Owner: `statut` + `proprietaire_id`.
 * A user-id variable left out of the request is not applied as a filter.
 */
export const GET_VERSEMENTS_BY_USER_QUERY = `
  query GetVersementsByUser($statut: Int!, $gestionnaire_id: Int, $proprietaire_id: Int) {
    getContratGestionByKeyWords(
      statut: $statut
      gestionnaire_id: $gestionnaire_id
      proprietaire_id: $proprietaire_id
      orderBy: [{ column: ID, order: ASC }]
    ) {
      id
      numero_contrat
      compte_bancaire_iban
      observation
      gestionnaire {
        id
        name
      }
      proprietaire {
        id
        name
      }
      depots_bancaires {
        id
        montant
        devise
        date_depot
        moyen_depot
        type_depot
        reference_transaction
        piece_jointe
      }
    }
  }
`;
