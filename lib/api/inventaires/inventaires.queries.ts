/**
 * Inventory items (one record per item of a move-in or move-out inventory), most recent first.
 * - Super admin (role id 1200): no filter → every item.
 * - Owner: `proprietaire_id` → the items of their properties.
 * - Manager: `gestionnaire_id` → the items of the properties they manage.
 * `statut` (the item's condition) is optional; a variable left out of the request is not applied as a filter.
 */
export const GET_INVENTAIRES_BY_USER_QUERY = `
  query GetInventairesByUser($gestionnaire_id: Int, $proprietaire_id: Int, $statut: Int) {
    getInventaireByKeyWords(
      gestionnaire_id: $gestionnaire_id
      proprietaire_id: $proprietaire_id
      statut: $statut
      orderBy: [{ column: DATE_INVENTAIRE, order: DESC }, { column: ID, order: ASC }]
    ) {
      id
      date_inventaire
      inventaire_type
      cout
      photos
      element
      statut
      user {
        id
        name
      }
      gestionnaire {
        id
        name
      }
      proprietaire {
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
        quartier {
          id
          denomination
        }
      }
      contrat_location {
        id
        locataire {
          id
          name
        }
      }
      contrat_gestion {
        id
        numero_contrat
      }
    }
  }
`;
