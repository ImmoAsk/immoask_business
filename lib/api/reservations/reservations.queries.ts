/**
 * Reservations (short stays) by status, ordered by id.
 * - Super admin (role id 1200): only `statut` is sent → every reservation with that status.
 * - Owner: `statut` + `proprietaire_id`. Any other role: `statut` + `user_id`.
 * A variable left out of the request is not applied as a filter; given together, the two ids must both match.
 */
export const GET_RESERVATIONS_BY_USER_ID_QUERY = `
  query GetReservationsByUserID($statut: Int!, $user_id: Int, $proprietaire_id: Int) {
    getReservationsByKeyWords(
      statut: $statut
      user_id: $user_id
      proprietaire_id: $proprietaire_id
      orderBy: [{ column: ID, order: ASC }]
    ) {
      id
      date_arrive
      date_depart
      pickup_place
      email_reservateur
      phone_reservateur
      fullname_reservateur
      statut
      adulte
      enfant
      client {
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
      propriete {
        id
        titre
        nuo
        nuitee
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
