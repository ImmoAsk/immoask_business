import type { PropertyKind } from "@/components/ui/property_thumbnail";
import { encaissementReceiptUrl } from "@/lib/api/config";
import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import {
  ENCAISSEMENT_STATUT_VALUES,
  TYPE_ENCAISSEMENT_VALUES,
  type EncaissementItem,
} from "@/lib/api/rent_collections/rent_collections.types";
import type {
  RentCollection,
  RentCollectionLine,
  RentCollectionLineKind,
  RentCollectionsData,
  RentCollectionStatus,
} from "../types";
import { isReceived, linesTotal } from "./rent_collections_money";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Thumbnail kind from the property category, falling back on the usage. */
function kindOf({ contrat: { propriete } }: EncaissementItem): PropertyKind {
  const category = normalize(propriete.categorie_propriete?.denomination ?? "");
  if (category.includes("terrain") || category.includes("parcelle"))
    return "terrain";
  if (category.includes("immeuble")) return "immeuble";
  if (category.includes("studio") || category.includes("chambre"))
    return "studio";
  if (category.includes("appart")) return "appartement";
  if (/boutique|magasin|bureau|commerc|entrepot/.test(category))
    return "boutique";
  if (category.includes("villa") || category.includes("maison")) return "villa";
  return propriete.usage === "Commercial" ? "boutique" : "villa";
}

/** "Appartement N°2041", or the property title without a category. */
function propertyTitle({ contrat: { propriete } }: EncaissementItem) {
  const category = propriete.categorie_propriete?.denomination?.trim();
  return category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre;
}

const KIND_BY_TYPE: Record<number, RentCollectionLineKind> = {
  [TYPE_ENCAISSEMENT_VALUES.LoyerAncien]: "loyer",
  [TYPE_ENCAISSEMENT_VALUES.Loyer]: "loyer",
  [TYPE_ENCAISSEMENT_VALUES.Caution]: "caution",
  [TYPE_ENCAISSEMENT_VALUES.Charges]: "charges",
  [TYPE_ENCAISSEMENT_VALUES.Service]: "service",
};

const KIND_LABEL: Record<RentCollectionLineKind, string> = {
  loyer: "Loyer",
  caution: "Caution",
  charges: "Charges",
  service: "Prestation",
};

/** "2026-11" / "2026-11-01" → "novembre 2026"; any other text is kept as is. */
function periodLabel(period: string) {
  const match = /^(\d{4})-(\d{2})/.exec(period.trim());
  if (!match) return period.trim();
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** The management agreement of the payment, or of its lease. */
const managementOf = (item: EncaissementItem) =>
  item.contrat_gestion ?? item.contrat.contrat_gestion;

/** One line per payment: the backend records a single amount and type per encaissement (unknown types count as rent). */
function lineOf(item: EncaissementItem): RentCollectionLine {
  const kind = KIND_BY_TYPE[item.type_encaissement ?? TYPE_ENCAISSEMENT_VALUES.Loyer] ?? "loyer";
  const period = periodLabel(item.periode_couverte);
  const management = managementOf(item);
  return {
    kind,
    label: kind === "loyer" && period ? `Loyer ${period}` : KIND_LABEL[kind],
    amount: item.montant_final,
    // Agency commission applies to rent only, when the agreement is paid as a percentage.
    ...(kind === "loyer" && management?.taux_gestion ? { commissionPercent: management.taux_gestion } : {}),
  };
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** A backend payment as the rent collections screen shows it. */
export function toRentCollection(item: EncaissementItem, today: string): RentCollection {
  const received = item.statut === ENCAISSEMENT_STATUT_VALUES.Encaisse;
  const dueDate = item.date_paiement.slice(0, 10);
  const date = (received ? (item.date_encaissement ?? item.date_paiement) : item.date_paiement).slice(0, 10);
  const late = !received && dueDate < today ? daysBetween(dueDate, today) : 0;
  const receiptUrl = encaissementReceiptUrl(item.recu?.trim());
  const status: RentCollectionStatus = received
    ? receiptUrl
      ? "recu_genere"
      : "encaisse"
    : late > 0
      ? "en_retard"
      : "en_attente";
  const management = managementOf(item);
  const { propriete, locataire } = item.contrat;
  return {
    id: item.id,
    reference: `ENC-${item.id.padStart(4, "0")}`,
    date,
    tenant: { name: locataire?.name ?? "—", phone: locataire?.phone ?? "" },
    bien: {
      title: propertyTitle(item),
      kind: kindOf(item),
      quartier: propriete.quartier?.denomination ?? "",
      city: propriete.ville?.denomination ?? "",
    },
    management: { reference: management ? agreementReference(management) : "" },
    lines: [lineOf(item)],
    // The backend does not record the payment channel.
    channel: "autre",
    channelLabel: "Canal non précisé",
    status,
    ...(receiptUrl ? { receiptUrl } : {}),
    ...(late > 0 ? { daysLate: late } : {}),
  };
}

/** "YYYY-MM" of the month before `today`. */
function previousMonth(today: string) {
  const [year, month] = today.split("-").map(Number);
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
}

/** Rent received last month, per management agreement (for the trend). */
function previousMonthRents(collections: RentCollection[], today: string) {
  const month = previousMonth(today);
  const totals = new Map<string, number>();
  for (const collection of collections) {
    if (!isReceived(collection) || !collection.date.startsWith(month)) continue;
    const reference = collection.management.reference;
    totals.set(reference, (totals.get(reference) ?? 0) + linesTotal(collection, "loyer"));
  }
  return [...totals].map(([management, amount]) => ({ management, amount }));
}

export function toRentCollectionsData(items: EncaissementItem[], today: string): RentCollectionsData {
  const collections = items.map((item) => toRentCollection(item, today));
  return {
    asOf: today,
    collections,
    previousMonthRents: previousMonthRents(collections, today),
    // The backend does not say whether deposits are held in escrow.
    escrowActive: false,
  };
}
