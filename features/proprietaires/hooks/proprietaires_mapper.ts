import { previousMonthEnds } from "@/features/locataires/hooks/locataires_mapper";
import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import { photoOf, propertyKindOf } from "@/features/portofolios/hooks/portofolio_mapper";
import type { ProprietaireContratItem } from "@/lib/api/landlords/landlords.types";
import { CONTRAT_STATUT_VALUES } from "@/lib/api/rent_agreements/rent_agreements.types";
import type { Proprietaire, ProprietaireBien, ProprietairesData } from "../types";

const HISTORY_MONTHS = 6;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function groupBy(items: ProprietaireContratItem[], keyOf: (item: ProprietaireContratItem) => string) {
  const groups = new Map<string, ProprietaireContratItem[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return groups;
}

/** Properties still assigned to the contract (not withdrawn). */
function biensOf(item: ProprietaireContratItem): ProprietaireBien[] {
  return item.proprietes
    .filter((assignment) => !assignment.date_retrait)
    .map(({ propriete }) => {
      const category = propriete.categorie_propriete?.denomination?.trim();
      const { lat_propriete: lat, long_propriete: lng } = propriete;
      return {
        id: propriete.id,
        title: category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre,
        reference: `N°${propriete.nuo}`,
        kind: propertyKindOf(category, propriete.usage),
        quartier: propriete.quartier?.denomination ?? "",
        city: propriete.ville?.denomination ?? "",
        coordinates: lat && lng ? { lat, lng } : null,
        lots: 1,
        management: { reference: agreementReference(item) },
        photoUrl: photoOf({ propriete }),
      };
    });
}

/** Monthly rents of the contract's running leases, and the manager's fee on them. */
function moneyOf(item: ProprietaireContratItem) {
  const rents = sum(
    item.contrats_location
      .filter((lease) => lease.statut === CONTRAT_STATUT_VALUES.EnCours)
      .map((lease) => lease.montant_final),
  );
  const fee = item.taux_gestion != null ? (rents * item.taux_gestion) / 100 : Math.min(rents, item.montant_fixe ?? 0);
  return { rents, fee };
}

/**
 * Payouts ("depots_bancaires") of the owner's contracts. A contract with rents is:
 * paid once a deposit is dated this month, planned when its next deposit is in the future, waiting otherwise.
 */
function reversementOf(items: ProprietaireContratItem[], today: string): Proprietaire["reversement"] {
  const deposits = items
    .flatMap((item) => item.depots_bancaires)
    .map((deposit) => ({ date: deposit.date_depot.slice(0, 10), method: deposit.moyen_depot }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const last = deposits.filter((deposit) => deposit.date <= today).at(-1);
  const next = deposits.find((deposit) => deposit.date > today);

  const monthStart = `${today.slice(0, 7)}-01`;
  const amountDue = sum(
    items
      .filter((item) => !item.depots_bancaires.some((deposit) => deposit.date_depot.slice(0, 10) >= monthStart))
      .map(moneyOf)
      .map(({ rents, fee }) => Math.round(rents - fee)),
  );
  const method = (last ?? next)?.method ?? "";
  return {
    status: amountDue > 0 ? "en_attente" : next ? "planifie" : "a_jour",
    channel: /mobile|money|flooz/i.test(method) ? "mobile_money" : "virement",
    label: capitalize(method.replace(/_/g, " ").toLowerCase()),
    lastTransferDate: last?.date,
    scheduledDate: next?.date,
    amountDue,
  };
}

/** One owner, from their management contracts (at least one). */
function toProprietaire(items: ProprietaireContratItem[], today: string): Proprietaire {
  const { proprietaire } = items[0];
  const money = items.map(moneyOf);
  const monthlyRevenue = sum(money.map(({ rents }) => rents));
  const fees = sum(money.map(({ fee }) => fee));
  const endDates = items.flatMap((item) => (item.date_fin ? [item.date_fin.slice(0, 10)] : [])).sort();
  return {
    id: proprietaire.id,
    name: proprietaire.name,
    // The backend records neither where the owner lives nor whether the mandate is exclusive.
    profile: "inconnu",
    residence: proprietaire.adresse?.trim() ?? "",
    email: proprietaire.email,
    phone: proprietaire.phone ?? "",
    status: "actif",
    mandate: {
      startDate: items.map((item) => item.date_debut.slice(0, 10)).sort()[0],
      // The next contract to end.
      endDate: endDates.find((date) => date >= today) ?? endDates.at(-1),
      // Contracts may have different rates: the overall one.
      feePercent: monthlyRevenue > 0 ? Math.round((fees / monthlyRevenue) * 10_000) / 100 : (items[0].taux_gestion ?? 0),
    },
    // A property may be listed under several contracts.
    biens: [...new Map(items.flatMap(biensOf).map((bien) => [bien.id, bien])).values()],
    monthlyRevenue,
    reversement: reversementOf(items, today),
  };
}

function toProprietaires(items: ProprietaireContratItem[], today: string) {
  return [...groupBy(items, (item) => item.proprietaire.id).values()]
    .map((contracts) => toProprietaire(contracts, today))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/** Owners whose contract had started by the end of each previous month (ended contracts are not loaded). */
function ownersHistoryOf(items: ProprietaireContratItem[], today: string) {
  return previousMonthEnds(today, HISTORY_MONTHS).map(
    (end) => new Set(items.filter((item) => item.date_debut.slice(0, 10) <= end).map((item) => item.proprietaire.id)).size,
  );
}

export function toProprietairesData(items: ProprietaireContratItem[], today: string): ProprietairesData {
  const contracts = [...groupBy(items, agreementReference)];
  return {
    asOf: today,
    proprietaires: toProprietaires(items, today),
    proprietairesByContract: Object.fromEntries(
      contracts.map(([reference, group]) => [reference, toProprietaires(group, today)]),
    ),
    ownersHistory: ownersHistoryOf(items, today),
    contractOwnersHistory: contracts.map(([management, group]) => ({ management, owners: ownersHistoryOf(group, today) })),
  };
}
