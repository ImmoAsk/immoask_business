import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import {
  RENT_PAYMENT_STATUS_VALUES,
  type RentPaymentItem,
  type RentPaymentWithEncaissements,
} from "@/lib/api/rent_payments/rent_payments.types";
import type { RentPayment, RentPaymentsData } from "../types";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Appartement N°6149", or the property title without a category. */
function titleOf({ propriete }: Pick<RentPaymentItem, "propriete">) {
  const category = propriete.categorie_propriete?.denomination?.trim();
  return category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre || `Bien N°${propriete.nuo}`;
}

/**
 * One month of a lease's rent. What was paid is the sum of the payments' `montant_final` for the month, compared with
 * the rent: full, partial or nothing. A month the API marks paid without any payment found counts as fully paid.
 * The payment method is not recorded.
 */
export function toRentPayment(item: RentPaymentWithEncaissements): RentPayment {
  const period = item.due_date.slice(0, 7);
  const rent = item.montant ?? item.contrat.montant_final;
  const received = item.encaissements.reduce((sum, payment) => sum + payment.montant_final, 0);
  const paid = received > 0 ? received : item.statut === RENT_PAYMENT_STATUS_VALUES.Paid ? rent : 0;
  const paidDate = item.encaissements
    .map((payment) => (payment.date_encaissement ?? payment.date_paiement).slice(0, 10))
    .sort()
    .at(-1);
  return {
    id: `${item.contrat.id}-${period}`,
    reference: `PAY-${period}-${item.contrat.id}`,
    period,
    dueDate: item.due_date.slice(0, 10),
    ...(paidDate ? { paidDate } : {}),
    tenant: { name: item.contrat.locataire?.name ?? "Locataire inconnu", phone: item.contrat.locataire?.phone ?? "" },
    bien: {
      title: titleOf(item),
      quartier: item.propriete.quartier?.denomination ?? "",
      city: item.propriete.ville?.denomination ?? "",
    },
    management: { reference: item.contrat.contrat_gestion ? agreementReference(item.contrat.contrat_gestion) : "" },
    rent,
    paid,
    settlement: paid > 0 ? { method: "autre", label: "Mode non précisé" } : null,
  };
}

export function toRentPaymentsData(items: RentPaymentWithEncaissements[], today: string): RentPaymentsData {
  return {
    asOf: today,
    payments: items
      .map(toRentPayment)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate) || a.tenant.name.localeCompare(b.tenant.name, "fr")),
  };
}
