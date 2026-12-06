// Accounting: income and expense entries of properties and owners.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion } from "../management_agreements/management_agreements.types";
import type { Categorie_propriete, Propriete } from "../properties/properties.types";
import type { Contrat } from "../rent_agreements/rent_agreements.types";
import type { ID } from "../shared/shared.types";

/** One accounting entry (income or expense), optionally tied to a property, owner and lease. */
export type Mouvement_comptable = {
  id: ID;
  propriete: Propriete | null;
  statut: number | null;
  proprietaire: User | null;
  /** Manager whose books carry the entry. */
  gestionnaire: User | null;
  montant: number;
  contrat: Contrat | null;
  /** Receipt file. */
  recu: string | null;
  description: string | null;
  type_mouvement: string;
  source_mouvement: string;
  date_paiement: string | null;
  created_at: string | null;
};

// ─── Query results ─────────────────────────────────────────────────────────

/** `Mouvement_comptable.type_mouvement` values. "bilan" entries are bank deposits. */
export const MOUVEMENT_TYPE_VALUES = { Entree: "entree", Sortie: "sortie", Bilan: "bilan" } as const;

/** `Mouvement_comptable.source_mouvement` values in use. */
export const MOUVEMENT_SOURCE_VALUES = {
  Loyer: "loyer",
  Caution: "caution",
  Depot: "depot",
  Commission: "commission",
  Entretien: "entretien",
  Reparation: "reparation",
} as const;

/** `Mouvement_comptable.statut` of a settled entry (nearly all of them); any other value is shown as pending. */
export const MOUVEMENT_STATUT_REGLE = 1;

/** The fields selected by GET_MOUVEMENT_COMPTABLE_BY_USER_QUERY. (`propriete` is never filled: the lease has it.) */
export type MouvementComptableItem = Pick<
  Mouvement_comptable,
  "id" | "statut" | "montant" | "description" | "type_mouvement" | "source_mouvement" | "date_paiement" | "created_at"
> & {
  proprietaire: Pick<User, "id" | "name"> | null;
  gestionnaire: Pick<User, "id" | "name"> | null;
  contrat:
    | (Pick<Contrat, "id"> & {
        locataire: Pick<User, "id" | "name"> | null;
        propriete: Pick<Propriete, "id" | "titre" | "nuo"> & {
          categorie_propriete: Pick<Categorie_propriete, "id" | "denomination"> | null;
        };
        contrat_gestion: Pick<Contrat_gestion, "id" | "numero_contrat"> | null;
      })
    | null;
};

/** Variables of `getMouvementsComptablesByKeyWords`, all optional; no user id is sent for the super admin. */
export type MouvementsComptablesFilters = {
  statut?: number;
  proprietaire_id?: number;
  gestionnaire_id?: number;
  source_mouvement?: string;
  type_mouvement?: string;
  contrat_id?: number;
};
