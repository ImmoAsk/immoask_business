// Tenants ("locataires") as their leases give them.
import type { RentAgreementItem } from "../rent_agreements/rent_agreements.types";

/** A lease as GET_LOCATAIRE_BY_CONTRAT_GESTION_USER_ID_QUERY selects it. */
export type LocataireContratItem = Pick<
  RentAgreementItem,
  "id" | "date_debut" | "date_fin" | "montant_final" | "statut" | "locataire"
> & {
  contrat_gestion: Pick<NonNullable<RentAgreementItem["contrat_gestion"]>, "id" | "numero_contrat"> | null;
  propriete: Omit<RentAgreementItem["propriete"], "cout_mensuel" | "caution_avance">;
};
