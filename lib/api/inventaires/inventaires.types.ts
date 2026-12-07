// Move-in and move-out inventories ("états des lieux"): one record per item checked.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion } from "../management_agreements/management_agreements.types";
import type { Categorie_propriete, Propriete } from "../properties/properties.types";
import type { Contrat } from "../rent_agreements/rent_agreements.types";
import type { ID, Quartier } from "../shared/shared.types";

/** Inventaire d'entrée ou de sortie d'un logement: one item of the property and its condition. */
export type Inventaire = {
  id: ID;
  /** Who recorded it. */
  user: User | null;
  gestionnaire: User | null;
  proprietaire: User | null;
  propriete: Propriete | null;
  contrat_location: Contrat | null;
  contrat_gestion: Contrat_gestion | null;
  date_inventaire: string;
  /** "entree" or "sortie". */
  inventaire_type: string;
  /** Value of the item, or its repair cost when damaged, FCFA. */
  cout: number | null;
  /** File names separated by commas. */
  photos: string;
  element: string;
  /** See INVENTAIRE_STATUT_VALUES. */
  statut: number;
};

// ─── Query results ─────────────────────────────────────────────────────────

/** `Inventaire.statut` values: condition of the item. */
export const INVENTAIRE_STATUT_VALUES = { Endommage: 0, Bon: 1, Excellent: 2 } as const;

/** `Inventaire.inventaire_type` values. */
export const INVENTAIRE_TYPE_VALUES = { Entree: "entree", Sortie: "sortie" } as const;

type Person = Pick<User, "id" | "name"> | null;

/** The fields selected by GET_INVENTAIRES_BY_USER_QUERY. */
export type InventaireItem = Pick<
  Inventaire,
  "id" | "date_inventaire" | "inventaire_type" | "cout" | "photos" | "element" | "statut"
> & {
  user: Person;
  gestionnaire: Person;
  proprietaire: Person;
  propriete: (Pick<Propriete, "id" | "titre" | "nuo"> & {
    categorie_propriete: Pick<Categorie_propriete, "id" | "denomination"> | null;
    quartier: Pick<Quartier, "id" | "denomination"> | null;
  }) | null;
  contrat_location: (Pick<Contrat, "id"> & { locataire: Person }) | null;
  contrat_gestion: Pick<Contrat_gestion, "id" | "numero_contrat"> | null;
};

/** Variables of `getInventaireByKeyWords`: every filter is optional, one left out is not applied. */
export type InventairesFilters = {
  gestionnaire_id?: number;
  proprietaire_id?: number;
  statut?: number;
};
