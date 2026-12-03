// Portfolios ("portofolios"): a property under management, with its owner, manager and delegate.
import type { User } from "../accounts/accounts.types";
import type {
  Categorie_propriete,
  Image,
  Offre,
  Propriete,
} from "../properties/properties.types";
import type { Adresse, ID, Quartier, Ville } from "../shared/shared.types";

// ─── Enums (sent and received by name; *_VALUES gives the backend number) ───

export const STATUT_PROPRIETE_VALUES = {
  AgentImmobilierGestion: 202,
  GerantImmobilierGestion: 412,
} as const;
export type StatutPropriete = keyof typeof STATUT_PROPRIETE_VALUES;

export type Portofolio = {
  id: ID;
  propriete: Propriete;
  statut: StatutPropriete | null;
  delegue_gestion: User | null;
  gestionnaire: User | null;
  proprietaire: User | null;
};

// ─── Query results ─────────────────────────────────────────────────────────

/** Role id of the super admin (sees every portfolio, so the query is sent without arguments). */
export { SUPER_ADMIN_ROLE_ID } from "../shared/roles";

/** The fields selected by GET_PORTOFOLIO_PROPERTIES_QUERY. */
export type PortofolioPropertyItem = Pick<Portofolio, "id"> & {
  propriete: Pick<
    Propriete,
    | "id"
    | "titre"
    | "surface"
    | "usage"
    | "est_disponible"
    | "cout_mensuel"
    | "nuo"
    | "piece"
    | "salon"
    | "lat_propriete"
    | "long_propriete"
    | "etage"
    | "garage"
    | "wc_douche_interne"
    | "est_meuble"
    | "piscine"
    | "jardin"
    | "balcon"
    | "gardien_securite"
    | "cout_vente"
  > & {
    /** What the property is offered for: denomination "louer", "vendre" or "bailler". */
    offre: Pick<Offre, "denomination"> | null;
    adresse: Pick<Adresse, "libelle"> | null;
    /** Pictures and videos; `url` / `uri` is a file name under PROPERTY_VISUALS_URL. */
    visuels:
      | (Pick<Image, "url" | "uri" | "position" | "est_image"> | null)[]
      | null;
    categorie_propriete: Pick<Categorie_propriete, "denomination"> | null;
    ville: Pick<Ville, "denomination"> | null;
    quartier: Pick<Quartier, "denomination"> | null;
  };
  proprietaire: Pick<User, "name"> | null;
};

/** The half of PortofolioPropertyItem that GET_PORTOFOLIO_PLACES_QUERY selects. */
export type PortofolioPlaceItem = Pick<PortofolioPropertyItem, "id"> & {
  propriete: Pick<PortofolioPropertyItem["propriete"], "adresse" | "categorie_propriete" | "ville" | "quartier">;
};

/** Optional filters of `getPortofolioPropertyByUserID` (ignored for the super admin). */
export type PortofolioPropertiesFilters = {
  statut?: number;
  proprietaire_id?: number;
  gestionnaire_id?: number;
  delegue_gestion_id?: number;
};
