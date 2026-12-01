// Rent collections ("encaissements"): rent received for a lease, and rent prompts.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion } from "../management_agreements/management_agreements.types";
import type {
  Categorie_propriete,
  Propriete,
} from "../properties/properties.types";
import type { Contrat } from "../rent_agreements/rent_agreements.types";
import type { ID, Quartier, Ville } from "../shared/shared.types";

/** A rent amount due or collected for a lease. Every field is nullable in the schema. */
export type RentCollection = {
  id: ID | null;
  montant: number | null;
  statut: number | null;
  contrat_id: number | null;
};

/** Result of a rent prompt (request / reminder for a rent). */
export type RentPromptResult = {
  status: string | null;
  message: string | null;
  rent: RentCollection | null;
};

/** A rent payment received ("encaissement") for a lease. */
export type Encaissement = {
  id: ID;
  date_encaissement: string | null;
  date_paiement: string;
  contrat: Contrat;
  /** Management agreement the payment falls under (nullable in the schema). */
  contrat_gestion: Contrat_gestion | null;
  /** The user who recorded / received the payment. */
  encaisseur: User;
  observation: string | null;
  /** Receipt file. */
  recu: string | null;
  type_encaissement: number | null;
  statut: number | null;
  periode_couverte: string;
  /** `Int` in the schema (whole currency units). */
  montant_final: number;
};

// ─── Query results ─────────────────────────────────────────────────────────

/** `Encaissement.statut` values: 1 = pending (due, not received yet), 2 = received. */
export const ENCAISSEMENT_STATUT_VALUES = { EnAttente: 1, Encaisse: 2 } as const;

/** `Encaissement.type_encaissement` values: 0 or 1 = rent, 2 = deposit, 3 = charges, 4 = service. */
export const TYPE_ENCAISSEMENT_VALUES = {
  /** 0 is also rent (every payment recorded so far carries it). */
  LoyerAncien: 0,
  Loyer: 1,
  Caution: 2,
  Charges: 3,
  Service: 4,
} as const;

type EncaissementUser = Pick<User, "id" | "name" | "email" | "phone" | "avatar">;

type EncaissementContratGestion = Pick<
  Contrat_gestion,
  | "id"
  | "numero_contrat"
  | "observation"
  | "mode_renumeration"
  | "taux_gestion"
  | "montant_fixe"
> & {
  proprietaire: Pick<User, "id" | "name"> | null;
  gestionnaire: Pick<User, "id" | "name"> | null;
};

/** The fields selected by GET_ENCAISSEMENTS_BY_USER_QUERY. */
export type EncaissementItem = Pick<
  Encaissement,
  | "id"
  | "date_encaissement"
  | "date_paiement"
  | "observation"
  | "recu"
  | "type_encaissement"
  | "statut"
  | "periode_couverte"
  | "montant_final"
> & {
  encaisseur: Pick<User, "id" | "name"> | null;
  contrat: Pick<
    Contrat,
    "id" | "date_debut" | "date_fin" | "montant_final" | "statut"
  > & {
    propriete: Pick<Propriete, "id" | "titre" | "nuo" | "usage"> & {
      categorie_propriete: Pick<
        Categorie_propriete,
        "id" | "denomination"
      > | null;
      quartier: Pick<Quartier, "id" | "denomination"> | null;
      ville: Pick<Ville, "id" | "denomination"> | null;
    };
    locataire: EncaissementUser | null;
    proprietaire: Pick<User, "id" | "name"> | null;
    contrat_gestion: EncaissementContratGestion | null;
  };
  contrat_gestion: EncaissementContratGestion | null;
};

/**
 * Variables of `getEncaissementsByKeyWords`: `statut` is required; `user_id` is ignored for the super admin.
 * `contrat_id` narrows to one lease (so one tenant), `contrat_gestion_id` to one management agreement.
 */
export type EncaissementsFilters = {
  statut: number;
  user_id?: number;
  contrat_gestion_id?: number;
  contrat_id?: number;
};
