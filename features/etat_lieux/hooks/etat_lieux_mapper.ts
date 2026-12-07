import { previousMonthEnds } from "@/features/locataires/hooks/locataires_mapper";
import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import {
  INVENTAIRE_STATUT_VALUES,
  INVENTAIRE_TYPE_VALUES,
  type InventaireItem,
} from "@/lib/api/inventaires/inventaires.types";
import type { EtatLieuxData, Inventory, InventoryItem, ItemCondition, ItemKind } from "../types";

const CONDITION_BY_STATUT: Record<number, ItemCondition> = {
  [INVENTAIRE_STATUT_VALUES.Endommage]: "endommage",
  [INVENTAIRE_STATUT_VALUES.Bon]: "bon",
  [INVENTAIRE_STATUT_VALUES.Excellent]: "excellent",
};

/** The backend element is free text: its kind is recognised by the start of a word, accents and case ignored. */
const KIND_PATTERNS: [RegExp, ItemKind][] = [
  [/\b(clim|ventil|split)/, "climatisation"],
  [/\b(refrig|frigo|congel|cuisini|four|micro|machine|lave|televi|tv|chauffe|plaque|hotte)/, "electromenager"],
  [/\b(lit|matelas|sommier|oreiller|drap)/, "literie"],
  [/\b(porte|fenetre|placard|volet|serrure|menuis|persienne)/, "menuiserie"],
  [/\b(mur|sol|carrel|plafond|peint|parquet|plinthe)/, "murs_sols"],
  [/\b(canape|fauteuil|table|chaise|armoire|commode|buffet|bureau|etagere|meuble)/, "mobilier"],
];

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function toKind(element: string): ItemKind {
  const text = normalize(element);
  return KIND_PATTERNS.find(([pattern]) => pattern.test(text))?.[1] ?? "autre";
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Appartement N°6122 · Adidogomé"; the property title replaces a missing category. */
function propertyLabel({ propriete }: InventaireItem) {
  if (!propriete) return "Bien non renseigné";
  const name = propriete.categorie_propriete?.denomination?.trim() || propriete.titre?.trim() || "Bien";
  const quartier = propriete.quartier?.denomination?.trim();
  return `${capitalize(name)} N°${propriete.nuo}${quartier ? ` · ${quartier}` : ""}`;
}

const nameOf = (user: { name: string | null } | null | undefined, fallback: string) => user?.name?.trim() || fallback;

/** "a.jpg, b.jpg" → 2. */
const photoCount = (photos: string | null) => (photos ?? "").split(",").filter((name) => name.trim()).length;

function toItem(item: InventaireItem): InventoryItem {
  return {
    id: item.id,
    element: item.element?.trim() || "Élément sans nom",
    kind: toKind(item.element ?? ""),
    condition: CONDITION_BY_STATUT[item.statut] ?? "bon",
    cost: item.cout ?? null,
    photos: photoCount(item.photos),
  };
}

/**
 * The backend stores one record per item: items of the same lease (or property, without one), type and day
 * make up one inventory.
 */
function inventoryKey(item: InventaireItem) {
  const scope = item.contrat_location ? `c${item.contrat_location.id}` : `p${item.propriete?.id ?? "?"}`;
  return `${scope}|${item.inventaire_type}|${item.date_inventaire.slice(0, 10)}`;
}

function toInventory(items: InventaireItem[]): Inventory {
  const [first] = items;
  const date = first.date_inventaire.slice(0, 10);
  const firstId = Math.min(...items.map((item) => Number(item.id)));
  return {
    id: inventoryKey(first),
    // The backend has no inventory number: the year and the inventory's first item id stand in for it.
    reference: `INV-${date.slice(0, 4)}-${String(firstId).padStart(4, "0")}`,
    type: first.inventaire_type === INVENTAIRE_TYPE_VALUES.Sortie ? "sortie" : "entree",
    date,
    property: propertyLabel(first),
    tenant: nameOf(first.contrat_location?.locataire, "Locataire non renseigné"),
    manager: nameOf(first.gestionnaire ?? first.user, "Non assigné"),
    management: first.contrat_gestion ? agreementReference(first.contrat_gestion) : "",
    items: items.map(toItem),
  };
}

export function toEtatLieuxData(items: InventaireItem[], today: string, months = 6): EtatLieuxData {
  const groups = new Map<string, InventaireItem[]>();
  for (const item of items) {
    const key = inventoryKey(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const inventories = [...groups.values()].map(toInventory).sort((a, b) => b.date.localeCompare(a.date));
  return {
    asOf: today,
    inventories,
    history: previousMonthEnds(today, months).map((end) => inventories.filter((inventory) => inventory.date <= end).length),
  };
}
