/** The property's own columns, pictures, offer and owner. */
const PORTOFOLIO_DETAILS = `
      proprietaire {
        name
      }
      propriete {
        id
        titre
        surface
        usage
        est_disponible
        cout_mensuel
        cout_vente
        nuo
        piece
        salon
        etage
        garage
        wc_douche_interne
        est_meuble
        piscine
        jardin
        balcon
        gardien_securite
        lat_propriete
        long_propriete
        visuels {
          url
          uri
          position
          est_image
        }
        offre {
          denomination
        }
      }`;

/** Where the property is, and its category. */
const PORTOFOLIO_PLACE = `
      propriete {
        adresse {
          libelle
        }
        categorie_propriete {
          denomination
        }
        ville {
          denomination
        }
        quartier {
          denomination
        }
      }`;

const portofolioQuery = (fields: string) => `
  query GetPortofolioProperties($statut: Int, $proprietaire_id: Int, $gestionnaire_id: Int, $delegue_gestion_id: Int) {
    getPortofolioPropertyByUserID(
      statut: $statut
      proprietaire_id: $proprietaire_id
      gestionnaire_id: $gestionnaire_id
      delegue_gestion_id: $delegue_gestion_id
    ) {
      id${fields}
    }
  }
`;

/**
 * Portfolio properties, optionally filtered (each argument is an `@eq` filter on the backend).
 * Other roles than the super admin: any of statut / proprietaire_id / gestionnaire_id / delegue_gestion_id.
 * A variable left out of the request is not applied as a filter.
 */
export const GET_PORTOFOLIO_PROPERTIES_QUERY = portofolioQuery(PORTOFOLIO_DETAILS + PORTOFOLIO_PLACE);

/**
 * The same fields in two halves, to send in parallel without variables for the super admin (role id 1200): the backend
 * resolves every field property by property, so one request for every portfolio takes about twice as long.
 */
export const GET_PORTOFOLIO_DETAILS_QUERY = portofolioQuery(PORTOFOLIO_DETAILS);
export const GET_PORTOFOLIO_PLACES_QUERY = portofolioQuery(PORTOFOLIO_PLACE);
