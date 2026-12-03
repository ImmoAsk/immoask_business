// Landlords ("proprietaires"): the link between a manager (gestionnaire) and an owner account.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion, Contrat_gestion_propriete } from "../management_agreements/management_agreements.types";
import type { RentAgreementItem } from "../rent_agreements/rent_agreements.types";
import type { ID } from "../shared/shared.types";
import type { Depot_bancaire } from "../versements/versements.types";

export type Proprietaire = {
  id: ID;
  date_creation: string | null;
  /** The managing user (gestionnaire). */
  gestionnaire: User;
  /** The owner's user account. */
  proprietaire: User;
  /** Occupation. */
  metier: string | null;
  statut: number | null;
};

// ─── Query results ─────────────────────────────────────────────────────────

/** A management agreement as GET_PROPRIETAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY selects it. An owner may have several. */
export type ProprietaireContratItem = Pick<
  Contrat_gestion,
  "id" | "numero_contrat" | "taux_gestion" | "montant_fixe" | "date_debut" | "date_fin"
> & {
  proprietaire: Pick<User, "id" | "name" | "email" | "phone" | "adresse">;
  /** Payouts made to the owner. */
  depots_bancaires: Pick<Depot_bancaire, "id" | "montant" | "devise" | "date_depot" | "moyen_depot" | "statut">[];
  contrats_location: Pick<RentAgreementItem, "id" | "montant_final" | "statut">[];
  proprietes: (Pick<Contrat_gestion_propriete, "id" | "date_retrait"> & {
    propriete: Pick<
      RentAgreementItem["propriete"],
      | "id"
      | "titre"
      | "nuo"
      | "usage"
      | "lat_propriete"
      | "long_propriete"
      | "visuels"
      | "categorie_propriete"
      | "quartier"
      | "ville"
    >;
  })[];
};
