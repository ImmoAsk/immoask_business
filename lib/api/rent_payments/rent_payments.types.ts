// Rent payments: one expected rent of a lease for a month.
import type { User } from "../accounts/accounts.types";
import type { Contrat_gestion } from "../management_agreements/management_agreements.types";
import type { EncaissementItem } from "../rent_collections/rent_collections.types";
import type { Propriete } from "../properties/properties.types";
import type { Contrat } from "../rent_agreements/rent_agreements.types";

export type RentPayment = {
  month: string;
  year: number;
  due_date: string;
  montant: number | null;
  contrat: Contrat;
  propriete: Propriete;
  statut: string;
};

// ─── Query results ─────────────────────────────────────────────────────────

/**
 * `status` argument of the rent payment queries: "paid" returns the months paid, any other value the months still due
 * ("unpaid" is used). The answer's `statut` repeats the value sent.
 */
export const RENT_PAYMENT_STATUS_VALUES = { Paid: "paid", Unpaid: "unpaid" } as const;
export type RentPaymentStatusValue = (typeof RENT_PAYMENT_STATUS_VALUES)[keyof typeof RENT_PAYMENT_STATUS_VALUES];

type Name = { denomination: string };

/** The fields selected by GET_RENT_PAYMENTS_BY_OWNER_QUERY / GET_RENT_PAYMENTS_BY_ADMIN_QUERY. */
export type RentPaymentItem = Pick<RentPayment, "month" | "year" | "due_date" | "montant" | "statut"> & {
  contrat: Pick<Contrat, "id" | "montant_final"> & {
    locataire: Pick<User, "id" | "name" | "phone"> | null;
    contrat_gestion: Pick<Contrat_gestion, "id" | "numero_contrat"> | null;
  };
  propriete: Pick<Propriete, "id" | "titre" | "nuo"> & {
    categorie_propriete: Name | null;
    quartier: Name | null;
    ville: Name | null;
  };
};

/** A month of rent with the rent payments ("encaissements") received for it: same lease, `periode_couverte` in the month. */
export type RentPaymentWithEncaissements = RentPaymentItem & {
  /** Received rent payments (statut 2, rent types), oldest first. Their `montant_final` adds up to what was paid. */
  encaissements: EncaissementItem[];
};
