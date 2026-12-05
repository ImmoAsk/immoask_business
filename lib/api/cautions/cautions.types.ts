// Tenants' security deposits ("cautions"), as set on their leases.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion } from "../management_agreements/management_agreements.types";
import type { Categorie_propriete, Propriete } from "../properties/properties.types";
import type { Contrat, RentAgreementsFilters } from "../rent_agreements/rent_agreements.types";
import type { Quartier, Ville } from "../shared/shared.types";

/** Variables of `getContractsByKeyWords`: `statut` is required, the ids are ignored for the super admin. */
export type LocataireCautionsFilters = RentAgreementsFilters;

/** A lease and its deposit, as GET_LOCATAIRE_CAUTIONS_BY_USER_QUERY selects them. */
export type LocataireCautionItem = Pick<
  Contrat,
  "id" | "date_debut" | "date_fin" | "montant_final" | "statut"
> & {
  /** Deposit set on the lease: a number of months of rent (e.g. 6), or an amount in FCFA. */
  caution: number | null;
  locataire: Pick<User, "id" | "name"> | null;
  propriete: Pick<Propriete, "id" | "titre" | "nuo" | "caution_avance"> & {
    categorie_propriete: Pick<Categorie_propriete, "id" | "denomination"> | null;
    quartier: Pick<Quartier, "id" | "denomination"> | null;
    ville: Pick<Ville, "id" | "denomination"> | null;
  };
  contrat_gestion: Pick<Contrat_gestion, "id" | "numero_contrat"> | null;
};
