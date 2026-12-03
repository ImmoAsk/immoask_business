import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import { photoOf, propertyKindOf } from "@/features/portofolios/hooks/portofolio_mapper";
import { encaissementReference } from "@/features/rent_collections/hooks/rent_collections_mapper";
import { encaissementReceiptUrl } from "@/lib/api/config";
import {
  ENCAISSEMENT_STATUT_VALUES,
  type EncaissementItem,
} from "@/lib/api/rent_collections/rent_collections.types";
import type { LocataireItem } from "@/lib/api/tenants/tenants.types";
import { formatShortDate } from "@/lib/utils/dates";
import type { Locataire, LocataireQuittance, LocatairesData } from "../types";
import { daysBetween } from "./locataires_dates";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** "YYYY-MM-DD" one month later (day clamped to the month's length: 31 Jan → 28/29 Feb). */
function addMonth(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10);
}

const isReceived = (item: EncaissementItem) => item.statut === ENCAISSEMENT_STATUT_VALUES.Encaisse;
const receivedOn = (item: EncaissementItem) => (item.date_encaissement ?? item.date_paiement).slice(0, 10);

/**
 * Payment status on `day`, from the payments recorded by then:
 * - `periode_couverte` is the first day of the period a payment covers, so the next rent is due one month after
 *   the latest covered period (or on the lease start without any payment);
 * - a payment still pending (statut 1) past its `date_paiement` is due too.
 * Late from the earliest overdue date; up to date otherwise.
 */
export function paymentStatusOn(item: LocataireItem, day: string): { late: boolean; daysLate: number } {
  const received = item.encaissements.filter((payment) => isReceived(payment) && receivedOn(payment) <= day);
  const lastCovered = received.reduce<string | null>((latest, payment) => {
    const period = payment.periode_couverte.slice(0, 10);
    return !latest || period > latest ? period : latest;
  }, null);
  const dueDates = [lastCovered ? addMonth(lastCovered) : item.date_debut.slice(0, 10)];
  for (const payment of item.encaissements) {
    if (!isReceived(payment)) dueDates.push(payment.date_paiement.slice(0, 10));
  }
  const overdue = dueDates.filter((date) => date < day).sort();
  return overdue.length ? { late: true, daysLate: daysBetween(overdue[0], day) } : { late: false, daysLate: 0 };
}

function quittanceOf(item: LocataireItem, today: string): LocataireQuittance {
  const receipt = item.dernier_recu;
  if (receipt) {
    return {
      kind: "envoyee",
      date: receivedOn(receipt),
      numero: encaissementReference(receipt.id),
      url: encaissementReceiptUrl(receipt.recu?.trim()),
    };
  }
  const pending = item.encaissements
    .filter((payment) => !isReceived(payment))
    .sort((a, b) => a.date_paiement.localeCompare(b.date_paiement))[0];
  if (pending) {
    const due = pending.date_paiement.slice(0, 10);
    return { kind: "en_attente", note: `${due < today ? "Échue le" : "Échéance le"} ${formatShortDate(due)}` };
  }
  return { kind: "en_attente", note: "Aucun reçu émis" };
}

/** A tenant row of `getLocataireByUser` as the tenants screen shows it. */
export function toLocataire(item: LocataireItem, today: string): Locataire {
  const { contrat, locataire } = item;
  const { propriete } = contrat;
  const category = propriete.categorie_propriete?.denomination?.trim();
  const { late, daysLate } = paymentStatusOn(item, today);
  const lastPayment = item.encaissements.filter(isReceived).map(receivedOn).sort().at(-1);
  const { lat_propriete: lat, long_propriete: lng } = propriete;
  return {
    id: locataire.id,
    name: locataire.name,
    // The lease does not carry the tenant's occupation: show their e-mail instead.
    occupation: locataire.email ?? "",
    phone: locataire.phone ?? "",
    bien: {
      id: propriete.id,
      title: category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre,
      reference: `N°${propriete.nuo}`,
      kind: propertyKindOf(category, propriete.usage),
      quartier: propriete.quartier?.denomination ?? "",
      city: propriete.ville?.denomination ?? "",
      coordinates: lat && lng ? { lat, lng } : null,
      photoUrl: photoOf({ propriete }),
    },
    management: { reference: contrat.contrat_gestion ? agreementReference(contrat.contrat_gestion) : "" },
    lease: {
      type: propriete.usage === "Commercial" ? "commercial" : "residentiel",
      startDate: item.date_debut.slice(0, 10),
      ...(contrat.date_fin ? { endDate: contrat.date_fin.slice(0, 10) } : {}),
    },
    rent: contrat.montant_final,
    payment: {
      status: late ? "en_retard" : "a_jour",
      // The backend does not record the payment channel.
      channel: "autre",
      label: lastPayment ? `Dernier paiement le ${formatShortDate(lastPayment)}` : "Aucun paiement reçu",
      ...(late ? { daysLate } : {}),
    },
    lastQuittance: quittanceOf(item, today),
  };
}

/** Last day of each of the `months` months before `today`'s, oldest first. */
export function previousMonthEnds(today: string, months: number) {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: months }, (_, index) =>
    new Date(Date.UTC(year, month - 1 - (months - index) + 1, 0)).toISOString().slice(0, 10),
  );
}

/**
 * Previous months per management agreement: tenants whose lease had started by the month's end, and how many
 * were up to date then. Built from today's tenants (finished leases are not loaded).
 */
function historyOf(items: LocataireItem[], today: string, months = 6): LocatairesData["history"] {
  const ends = previousMonthEnds(today, months);
  const byManagement = new Map<string, LocataireItem[]>();
  for (const item of items) {
    const reference = item.contrat.contrat_gestion ? agreementReference(item.contrat.contrat_gestion) : "";
    byManagement.set(reference, [...(byManagement.get(reference) ?? []), item]);
  }
  return [...byManagement].map(([management, group]) => {
    const active = ends.map((end) => group.filter((item) => item.date_debut.slice(0, 10) <= end));
    return {
      management,
      active: active.map((tenants) => tenants.length),
      upToDate: active.map((tenants, index) => tenants.filter((item) => !paymentStatusOn(item, ends[index]).late).length),
    };
  });
}

export function toLocatairesData(items: LocataireItem[], today: string): LocatairesData {
  return {
    asOf: today,
    locataires: items.map((item) => toLocataire(item, today)).sort((a, b) => a.name.localeCompare(b.name, "fr")),
    history: historyOf(items, today),
  };
}
