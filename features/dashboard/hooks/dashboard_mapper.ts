import { agreementReference, assignedProperties } from "@/features/management_agreements/hooks/management_agreements_mapper";
import { toEtatLieuxData } from "@/features/etat_lieux/hooks/etat_lieux_mapper";
import { toMaintenancesData } from "@/features/maintenances/hooks/maintenances_mapper";
import { encaissementReceiptUrl } from "@/lib/api/config";
import type { DashboardSources } from "@/lib/api/dashboard/dashboard.types";
import type { ManagementAgreementItem } from "@/lib/api/management_agreements/management_agreements.types";
import { CONTRAT_STATUT_VALUES, type RentAgreementItem } from "@/lib/api/rent_agreements/rent_agreements.types";
import {
  ENCAISSEMENT_STATUT_VALUES,
  TYPE_ENCAISSEMENT_VALUES,
  type EncaissementItem,
} from "@/lib/api/rent_collections/rent_collections.types";
import { formatAmount, MONTHS_LONG, parseMonth } from "@/lib/utils/format";
import type {
  DashboardActionReminderData,
  DashboardData,
  DashboardEncaissementPoint,
  DashboardQuery,
  DashboardRecentEncaissementData,
} from "../types";

/** Rate withheld for the OTR (Office Togolais des Recettes) on rents collected. */
const OTR_RATE = 0.05;
/** Day of the following month on which the month's net rents are paid out to the owners. */
const PAYOUT_DAY = "05";
/** Lines in "Derniers encaissements". */
const RECENT_SHOWN = 4;

const pad = (value: number) => String(value).padStart(2, "0");
const monthStart = (month: string) => `${month}-01`;
function monthEnd(month: string) {
  const { year, monthIndex } = parseMonth(month);
  return `${month}-${pad(new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate())}`;
}
function addMonths(month: string, delta: number) {
  const { year, monthIndex } = parseMonth(month);
  const date = new Date(Date.UTC(year, monthIndex + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}
const monthName = (month: string) => MONTHS_LONG[parseMonth(month).monthIndex];
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

const RENT_TYPES: number[] = [TYPE_ENCAISSEMENT_VALUES.LoyerAncien, TYPE_ENCAISSEMENT_VALUES.Loyer];
const isRent = (item: EncaissementItem) => RENT_TYPES.includes(item.type_encaissement ?? 0);
const isReceived = (item: EncaissementItem) => item.statut === ENCAISSEMENT_STATUT_VALUES.Encaisse;
/** Day the money came in (received), or was expected (pending). */
const dayOf = (item: EncaissementItem) => (isReceived(item) ? (item.date_encaissement ?? item.date_paiement) : item.date_paiement).slice(0, 10);

/**
 * The lease runs at some point of the month: started by its end, and not ended before its start. A finished lease
 * (statut 2) without an end date is left out, as when it ended is unknown.
 */
function isRunning(lease: RentAgreementItem, month: string) {
  if (lease.date_debut.slice(0, 10) > monthEnd(month)) return false;
  if (lease.date_fin) return lease.date_fin.slice(0, 10) >= monthStart(month);
  return lease.statut === CONTRAT_STATUT_VALUES.EnCours;
}

/** `caution` up to this value is a number of months of rent; above it, a fixed amount in FCFA. */
const DEPOSIT_MAX_MONTHS = 36;

/** Deposit of a lease, FCFA. */
const depositOf = (lease: RentAgreementItem) =>
  !lease.caution ? 0 : lease.caution <= DEPOSIT_MAX_MONTHS ? lease.caution * lease.montant_final : lease.caution;

/** Fee the manager keeps on what was collected for an agreement. */
function feeOf(agreement: Pick<ManagementAgreementItem, "taux_gestion" | "montant_fixe"> | undefined, collected: number) {
  if (!agreement || collected === 0) return 0;
  return agreement.taux_gestion != null ? (collected * agreement.taux_gestion) / 100 : Math.min(collected, agreement.montant_fixe ?? 0);
}

/** "Appartement N°6149" */
function propertyName(propriete: EncaissementItem["contrat"]["propriete"]) {
  const category = propriete.categorie_propriete?.denomination?.trim();
  return category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre || `Bien N°${propriete.nuo}`;
}

/** "IBAN •••• 1234" for an IBAN; any other text recorded in its place is shown as it is. */
function payoutAccount(iban: string | null) {
  const value = iban?.replace(/\s/g, "") ?? "";
  if (!value) return "IBAN non renseigné";
  return /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/i.test(value) ? `IBAN •••• ${value.slice(-4)}` : iban!.trim();
}

/**
 * The dashboard for the header's contract (null: all) and month, from the user's data.
 * Collected rent is the money received in the month; the collection rate compares, lease by lease, what was received
 * for the month (`periode_couverte`) with the rent of the leases running in it.
 */
export function toDashboardData(
  sources: DashboardSources,
  { contract, month }: DashboardQuery,
  today: string,
  firstName: string,
): DashboardData {
  const inScope = (reference: string) => contract === null || reference === contract;
  const agreementById = new Map(sources.agreements.map((agreement) => [agreement.id, agreement]));
  const agreements = sources.agreements.filter((agreement) => inScope(agreementReference(agreement)));
  const leases = sources.leases.filter((lease) => inScope(lease.contrat_gestion ? agreementReference(lease.contrat_gestion) : ""));
  const agreementOf = (item: EncaissementItem) => item.contrat_gestion ?? item.contrat.contrat_gestion;
  const encaissements = sources.encaissements.filter((item) => {
    const agreement = agreementOf(item);
    return inScope(agreement ? agreementReference(agreement) : "");
  });
  const rentsReceived = encaissements.filter((item) => isRent(item) && isReceived(item));
  const collectedIn = (m: string) => sum(rentsReceived.filter((item) => dayOf(item).startsWith(m)).map((item) => item.montant_final));

  // Rents due in the month and what was received for each.
  const running = leases.filter((lease) => isRunning(lease, month));
  const coveredBy = (lease: RentAgreementItem) =>
    sum(rentsReceived.filter((item) => item.contrat.id === lease.id && item.periode_couverte.startsWith(month)).map((item) => item.montant_final));
  const due = sum(running.map((lease) => lease.montant_final));
  const covered = sum(running.map((lease) => Math.min(lease.montant_final, coveredBy(lease))));
  const toRemind = running.filter((lease) => coveredBy(lease) < lease.montant_final).length;

  const collected = collectedIn(month);
  const previous = addMonths(month, -1);
  const collectedBefore = collectedIn(previous);

  // Net payout: each agreement's collected rents less its fee (rate from the agreement, or from the payment).
  const byAgreement = new Map<string, { amount: number; terms: Parameters<typeof feeOf>[0] }>();
  for (const item of rentsReceived.filter((entry) => dayOf(entry).startsWith(month))) {
    const agreement = agreementOf(item);
    const id = agreement?.id ?? "";
    const entry = byAgreement.get(id) ?? { amount: 0, terms: agreementById.get(id) ?? agreement ?? undefined };
    byAgreement.set(id, { ...entry, amount: entry.amount + item.montant_final });
  }
  const net = Math.round(sum([...byAgreement.values()].map(({ amount, terms }) => amount - feeOf(terms, amount))));

  // Occupancy of the properties under the agreements: occupied when a lease runs on them in the month.
  const properties = [...new Set(agreements.flatMap((agreement) => assignedProperties(agreement).map(({ propriete }) => propriete.id)))];
  const rented = new Set(running.map((lease) => lease.propriete.id));
  const occupied = properties.filter((id) => rented.has(id)).length;

  // Next payout: a deposit dated in the following month means the month was paid out.
  const payoutMonth = addMonths(month, 1);
  const deposits = sources.versements
    .filter((item) => inScope(agreementReference(item)))
    .flatMap((item) => item.depots_bancaires)
    .filter((deposit) => deposit.date_depot.startsWith(payoutMonth))
    .sort((a, b) => a.date_depot.localeCompare(b.date_depot));
  const owners = [...new Set(agreements.map((agreement) => agreement.proprietaire.name))];
  const single = agreements.length === 1 ? agreements[0] : undefined;

  // Chart: from the first month with a payment to the selected month.
  const firstMonth = rentsReceived.map((item) => dayOf(item).slice(0, 7)).sort()[0] ?? month;
  const history: DashboardEncaissementPoint[] = [];
  for (let current = firstMonth < month ? firstMonth : month; current <= month; current = addMonths(current, 1)) {
    history.push({ month: current, amount: collectedIn(current) });
  }

  const recent = encaissements
    .filter((item) => dayOf(item).startsWith(month))
    .sort((a, b) => dayOf(b).localeCompare(dayOf(a)) || Number(b.id) - Number(a.id))
    .map((item): DashboardRecentEncaissementData => {
      const { propriete } = item.contrat;
      return {
        id: item.id,
        tenantName: item.contrat.locataire?.name ?? "Locataire inconnu",
        propertyName: propertyName(propriete),
        location: [propriete.quartier?.denomination, propriete.ville?.denomination].filter(Boolean).join(", "),
        amount: item.montant_final,
        // The backend does not record the payment channel: the month the payment covers tells them apart.
        method: `Période ${monthName(item.periode_couverte.slice(0, 7)).toLowerCase()} ${item.periode_couverte.slice(0, 4)}`,
        status: isReceived(item) ? "paye" : dayOf(item) < today ? "en_retard" : "en_attente",
        receiptUrl: isReceived(item) ? encaissementReceiptUrl(item.recu?.trim()) : undefined,
      };
    });

  const maintenances = toMaintenancesData(sources.maintenances, sources.agreements, today).maintenances.filter(
    (maintenance) => inScope(maintenance.management.reference) && maintenance.status !== "resolue",
  );
  // Inventories of the month; one without a management agreement only shows when no contract is selected.
  const inventories = toEtatLieuxData(sources.inventaires, today).inventories.filter(
    (inventory) => inScope(inventory.management) && inventory.date.startsWith(month),
  );
  const [latestInventory] = inventories;
  const deposited = running.filter((lease) => depositOf(lease) > 0);
  const closed = month < today.slice(0, 7);

  const reminders: DashboardActionReminderData[] = [
    latestInventory
      ? {
          id: "etat_lieux",
          icon: "clipboardCheck",
          tone: "brand",
          title: `État des lieux ${latestInventory.type === "entree" ? "d'entrée" : "de sortie"}`,
          description: `${latestInventory.property.split(" · ")[0]} • ${latestInventory.tenant}`,
          meta: `${plural(inventories.length, "inventaire")} ce mois`,
          link: { href: "/app/inventaires", label: "Voir les inventaires" },
        }
      : {
          id: "etat_lieux",
          icon: "clipboardCheck",
          tone: "brand",
          title: "États des lieux",
          description: `Aucun inventaire en ${monthName(month).toLowerCase()}`,
        },
    {
      id: "cautions",
      icon: "shield",
      tone: "solid",
      title: "Dépôts de garantie",
      description: `${formatAmount(sum(deposited.map(depositOf)))} FCFA sécurisés`,
      meta: `${plural(deposited.length, "caution")} sur les baux en cours`,
    },
    {
      id: "otr",
      icon: "receipt",
      tone: "deep",
      title: "Précompte OTR Togo (5%)",
      description: `${formatAmount(Math.round(collected * OTR_RATE))} FCFA retenus`,
      meta: closed ? "Déclaration transmise" : "Déclaration prête",
    },
    {
      id: "maintenance",
      icon: "wrench",
      tone: "brand",
      title: "Maintenance & Travaux",
      description: maintenances[0]?.description ?? "Aucune intervention en cours",
      meta: maintenances[0]?.property,
      badge: maintenances.length > 0 ? plural(maintenances.length, "intervention") : undefined,
      link: maintenances.length > 0 ? { href: "/app/maintenances", label: "Voir les maintenances" } : undefined,
    },
    {
      id: "comptabilite",
      icon: "wallet",
      tone: "solid",
      title: "Comptabilité immobilière",
      description: `Journal des recettes ${monthName(month)}`,
      badge: closed ? "Clôturé" : "En cours",
      link: { href: "/app/comptabilites", label: "Consulter le bilan" },
    },
  ];

  return {
    greeting: {
      firstName,
      month,
      collectedRate: due === 0 ? 0 : Math.round((covered / due) * 100),
      tenantsToRemind: toRemind,
      synced: true,
    },
    kpis: [
      {
        id: "loyers_collectes",
        label: "Loyers collectés",
        value: collected,
        unit: "FCFA",
        icon: "cash",
        tone: "brand",
        footnote: {
          kind: "trend",
          deltaPercent: collectedBefore === 0 ? 0 : Math.round(((collected - collectedBefore) / collectedBefore) * 1000) / 10,
          comparedTo: monthName(previous),
        },
      },
      {
        id: "en_attente",
        label: "En attente / Retards",
        value: due - covered,
        unit: "FCFA",
        icon: "clock",
        tone: "warning",
        footnote: { kind: "alert", text: toRemind > 0 ? `${plural(toRemind, "locataire")} à relancer` : "Aucun locataire à relancer" },
      },
      {
        id: "taux_occupation",
        label: "Taux d'occupation",
        value: properties.length === 0 ? 0 : Math.round((occupied / properties.length) * 1000) / 10,
        unit: "%",
        icon: "building",
        tone: "deep",
        footnote: { kind: "occupancy", occupied, total: properties.length, vacant: properties.length - occupied },
      },
      {
        id: "solde_net",
        label: "Solde net à reverser",
        value: net,
        unit: "FCFA",
        icon: "bank",
        tone: "solid",
        footnote: {
          kind: "success",
          text: deposits.length > 0 ? "Versement effectué" : `Virement le ${Number(PAYOUT_DAY)} ${monthName(payoutMonth)}`,
        },
      },
    ],
    versement: {
      amount: net,
      bankName: single ? payoutAccount(single.compte_bancaire_iban) : plural(agreements.length, "compte"),
      accountHolder: owners.length === 1 ? owners[0] : owners.length === 0 ? "Aucun propriétaire" : "Plusieurs propriétaires",
      estimatedDate: deposits.at(-1)?.date_depot.slice(0, 10) ?? `${payoutMonth}-${PAYOUT_DAY}`,
      status: deposits.length > 0 ? "valide" : "en_attente",
    },
    encaissements: history,
    recentEncaissements: recent.slice(0, RECENT_SHOWN),
    recentEncaissementsTotal: recent.length,
    reminders,
  };
}
