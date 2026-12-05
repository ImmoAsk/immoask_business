import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import type { LocataireCautionItem } from "@/lib/api/cautions/cautions.types";
import type { Caution, CautionsData } from "../types";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Up to this value a deposit is a number of months of rent; above it, an amount in FCFA. */
const MAX_DEPOSIT_MONTHS = 36;

/**
 * The lease's `caution` (a number of months, e.g. 6), or the property's `caution_avance` when the lease has none.
 * Both hold either a number of months ("6") or an amount in FCFA ("100000").
 */
function depositOf(item: LocataireCautionItem): Pick<Caution, "mode" | "months" | "amount"> {
  const lease = Number(item.caution);
  const value = Number.isFinite(lease) && lease > 0 ? lease : Number(item.propriete.caution_avance);
  if (!Number.isFinite(value) || value <= 0) return { mode: "mois", months: 0, amount: 0 };
  return value <= MAX_DEPOSIT_MONTHS
    ? { mode: "mois", months: value, amount: value * item.montant_final }
    : { mode: "montant", amount: value };
}

/** "Appartement N°12 · Tokoin, Lomé", or the property title without a category. */
function propertyLabel({ propriete }: LocataireCautionItem) {
  const category = propriete.categorie_propriete?.denomination?.trim();
  const place = [propriete.quartier?.denomination, propriete.ville?.denomination].filter(Boolean).join(", ");
  const name = category ? `${capitalize(category)} N°${propriete.nuo}` : propriete.titre;
  return place ? `${name} · ${place}` : name;
}

/** A running lease as the deposits screen shows it. The deposit is taken as paid on the lease's start date. */
export function toCaution(item: LocataireCautionItem): Caution {
  return {
    id: item.id,
    reference: `CT-${item.id.padStart(4, "0")}`,
    agreement: {
      reference: `CL-${item.id.padStart(4, "0")}`,
      management: item.contrat_gestion ? agreementReference(item.contrat_gestion) : "",
      tenant: item.locataire?.name ?? "—",
      property: propertyLabel(item),
      monthlyRent: item.montant_final,
    },
    ...depositOf(item),
    depositedAt: item.date_debut.slice(0, 10),
    // The backend records no withdrawal from a deposit yet.
    movements: [],
  };
}

/** Last day of each of the `months` months before `today`'s, oldest first. */
function previousMonthEnds(today: string, months: number) {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: months }, (_, index) =>
    new Date(Date.UTC(year, month - 1 - (months - index) + 1, 0)).toISOString().slice(0, 10),
  );
}

export function toCautionsData(items: LocataireCautionItem[], today: string, months = 5): CautionsData {
  const cautions = items.map(toCaution);
  return {
    asOf: today,
    cautions,
    // Held at each previous month's end: deposits of today's running leases already started by then.
    heldHistory: previousMonthEnds(today, months).map((end) =>
      cautions.filter((caution) => caution.depositedAt <= end).reduce((sum, caution) => sum + caution.amount, 0),
    ),
  };
}
