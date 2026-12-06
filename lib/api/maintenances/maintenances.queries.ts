/**
 * Maintenance requests by status, ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every request with that status.
 * - Owner: `statut` + `proprietaire_id` → the requests on their properties.
 * - Manager: `statut` + `gestionnaire_id` → the requests on the properties they manage.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_MAINTENANCES_BY_USER_QUERY = `
  query GetMaintenancesByUser($statut: Int!, $user_id: Int, $proprietaire_id: Int, $gestionnaire_id: Int) {
    getMaintenancesByKeyWords(
      statut: $statut
      user_id: $user_id
      proprietaire_id: $proprietaire_id
      gestionnaire_id: $gestionnaire_id
      orderBy: [{ column: ID, order: ASC }]
    ) {
      id
      categorie
      description
      created_at
      statut
      proprietaire {
        id
        name
        phone
      }
      gestionnaire {
        id
        name
        phone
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
    }
  }
`;
