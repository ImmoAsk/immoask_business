import { agreementReference, assignedProperties } from "@/features/management_agreements/hooks/management_agreements_mapper";
import { MAINTENANCE_STATUT_VALUES, type MaintenanceItem } from "@/lib/api/maintenances/maintenances.types";
import type { ManagementAgreementItem } from "@/lib/api/management_agreements/management_agreements.types";
import type { Maintenance, MaintenanceCategory, MaintenancesData, MaintenanceStatus } from "../types";

const STATUS_BY_STATUT: Record<number, MaintenanceStatus> = {
  [MAINTENANCE_STATUT_VALUES.Nouvelle]: "nouvelle",
  [MAINTENANCE_STATUT_VALUES.EnTraitement]: "en_traitement",
  [MAINTENANCE_STATUT_VALUES.Resolue]: "resolue",
};

/** The backend category is free text: it is recognised by the start of a word, accents and case ignored. */
const CATEGORY_PATTERNS: [RegExp, MaintenanceCategory][] = [
  [/\bplomb/, "plomberie"],
  [/\belectri/, "electricite"],
  [/\bclim/, "climatisation"],
  [/\bserrur/, "serrurerie"],
  [/\bpeint/, "peinture"],
  [/\btoit/, "toiture"],
];

function toCategory(text: string): MaintenanceCategory {
  const normalized = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return CATEGORY_PATTERNS.find(([pattern]) => pattern.test(normalized))?.[1] ?? "autre";
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Appartement N°6122 · Adidogomé"; the property title replaces a missing category (titles are often empty). */
function propertyLabel({ propriete }: MaintenanceItem) {
  const name = propriete.categorie_propriete?.denomination?.trim() || propriete.titre?.trim() || "Bien";
  const quartier = propriete.quartier?.denomination?.trim();
  return `${capitalize(name)} N°${propriete.nuo}${quartier ? ` · ${quartier}` : ""}`;
}

const person = (user: MaintenanceItem["proprietaire"]) =>
  user?.name?.trim() ? { name: user.name.trim(), ...(user.phone?.trim() ? { phone: user.phone.trim() } : {}) } : undefined;

/** A backend request as the maintenances screen shows it; `agreement` is the property's management agreement. */
export function toMaintenance(item: MaintenanceItem, today: string, agreement?: ManagementAgreementItem): Maintenance {
  return {
    id: item.id,
    reference: `MT-${item.id.padStart(4, "0")}`,
    description: item.description?.trim() || "Sans description",
    category: toCategory(item.categorie),
    property: propertyLabel(item),
    owner: person(item.proprietaire),
    manager: person(item.gestionnaire),
    management: { reference: agreement ? agreementReference(agreement) : "" },
    // The screen needs a date: a request stored without one counts as created today.
    createdAt: item.created_at?.slice(0, 10) || today,
    status: STATUS_BY_STATUT[item.statut] ?? "nouvelle",
  };
}

export function toMaintenancesData(
  items: MaintenanceItem[],
  agreements: ManagementAgreementItem[],
  today: string,
): MaintenancesData {
  const byProperty = new Map<string, ManagementAgreementItem>();
  for (const agreement of agreements) {
    for (const { propriete } of assignedProperties(agreement)) byProperty.set(propriete.id, agreement);
  }
  return {
    asOf: today,
    maintenances: items.map((item) => toMaintenance(item, today, byProperty.get(item.propriete.id))),
    // The backend keeps no history of new requests: the card shows the current count only.
    newHistory: [],
  };
}
