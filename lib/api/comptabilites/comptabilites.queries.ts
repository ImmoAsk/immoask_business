/**
 * Accounting entries (income and expenses), ordered by id.
 * - Super admin (role id 1200): no user id is sent → every entry.
 * - Owner: `proprietaire_id` → their entries. Manager: `gestionnaire_id` → the entries of the owners they manage.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_MOUVEMENT_COMPTABLE_BY_USER_QUERY = `
  query GetMouvementComptableByUser(
    $statut: Int
    $proprietaire_id: Int
    $gestionnaire_id: Int
    $source_mouvement: String
    $type_mouvement: String
    $contrat_id: Int
  ) {
    getMouvementsComptablesByKeyWords(
      statut: $statut
      proprietaire_id: $proprietaire_id
      gestionnaire_id: $gestionnaire_id
      source_mouvement: $source_mouvement
      type_mouvement: $type_mouvement
      contrat_id: $contrat_id
      orderBy: [{ column: ID, order: ASC }]
    ) {
      id
      statut
      montant
      description
      type_mouvement
      source_mouvement
      date_paiement
      created_at
      proprietaire {
        id
        name
      }
      gestionnaire {
        id
        name
      }
      contrat {
        id
        locataire {
          id
          name
        }
        propriete {
          id
          titre
          nuo
          categorie_propriete {
            id
            denomination
          }
        }
        contrat_gestion {
          id
          numero_contrat
        }
      }
    }
  }
`;
