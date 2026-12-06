import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import {
  MOUVEMENT_SOURCE_VALUES,
  MOUVEMENT_STATUT_REGLE,
  MOUVEMENT_TYPE_VALUES,
  type MouvementComptableItem,
} from "@/lib/api/comptabilites/comptabilites.types";
import type { ManagementAgreementItem } from "@/lib/api/management_agreements/management_agreements.types";
import type { ComptabiliteCategory, ComptabiliteDeposit, ComptabiliteOperation, ComptabilitesData } from "../types";
import { COMPTABILITE_CATEGORIES } from "./comptabilites_categories";

const INCOME_BY_SOURCE: Record<string, ComptabiliteCategory> = {
  [MOUVEMENT_SOURCE_VALUES.Loyer]: "loyer",
  [MOUVEMENT_SOURCE_VALUES.Caution]: "caution",
};

const EXPENSE_BY_SOURCE: Record<string, ComptabiliteCategory> = {
  [MOUVEMENT_SOURCE_VALUES.Reparation]: "entretien",
  // Recorded as "Entretien des espaces communs".
  [MOUVEMENT_SOURCE_VALUES.Entretien]: "charges_communes",
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Money already collected and moved to the bank: neither income nor expense. Older ones are typed "bilan". */
function isBankDeposit(item: MouvementComptableItem) {
  return item.type_mouvement === MOUVEMENT_TYPE_VALUES.Bilan || item.source_mouvement === MOUVEMENT_SOURCE_VALUES.Depot;
}

/** Payment date, or the entry's creation date when the backend stored none ("0000-00-00"). */
function dateOf({ date_paiement, created_at }: MouvementComptableItem, today: string) {
  if (date_paiement && !date_paiement.startsWith("0000")) return date_paiement.slice(0, 10);
  return created_at?.slice(0, 10) || today;
}

/**
 * Without the backend's boilerplate: "Mouvement de sortie de Maintenance de 15200 CFA pour 2025-08-11" → "Maintenance".
 * Rents carry no text, or only their receipt's file name: the category's name is shown.
 */
function descriptionOf({ description }: MouvementComptableItem, category: ComptabiliteCategory) {
  const text = (description ?? "")
    .replace(/^Mouvement de (sortie|entr[ée]e) de /i, "")
    .replace(/ de [\d\s.,]+ (CFA|FCFA|XOF)( pour [\d-]+)?$/i, "")
    .trim();
  return text && !/^Reçu PDF/i.test(text) ? text : COMPTABILITE_CATEGORIES[category].short;
}

/** "Appartement N°2041", or the property title without a category; "—" without a lease. */
function propertyOf({ contrat }: MouvementComptableItem) {
  if (!contrat) return "—";
  const category = contrat.propriete.categorie_propriete?.denomination?.trim();
  return category ? `${capitalize(category)} N°${contrat.propriete.nuo}` : contrat.propriete.titre;
}

function toOperation(item: MouvementComptableItem, management: string, today: string): ComptabiliteOperation {
  const income = item.type_mouvement === MOUVEMENT_TYPE_VALUES.Entree;
  const category = income
    ? (INCOME_BY_SOURCE[item.source_mouvement] ?? "charges_locatives")
    : (EXPENSE_BY_SOURCE[item.source_mouvement] ?? "autre");
  const tenant = income ? item.contrat?.locataire?.name : undefined;
  return {
    id: item.id,
    reference: `OP-${item.id.padStart(4, "0")}`,
    date: dateOf(item, today),
    flow: income ? "recette" : "depense",
    category,
    description: descriptionOf(item, category),
    bien: propertyOf(item),
    management: { reference: management },
    ...(item.proprietaire?.name ? { owner: item.proprietaire.name } : {}),
    ...(item.gestionnaire?.name ? { manager: item.gestionnaire.name } : {}),
    ...(tenant ? { counterparty: tenant } : {}),
    amount: item.montant,
    status: item.statut === MOUVEMENT_STATUT_REGLE ? "regle" : income ? "en_attente" : "en_cours",
  };
}

export function toComptabilitesData(
  items: MouvementComptableItem[],
  agreements: ManagementAgreementItem[],
  today: string,
): ComptabilitesData {
  /**
   * The lease's contract; without a lease, the only contract between the entry's owner and manager.
   * Empty when it cannot be told.
   */
  const managementOf = ({ contrat, proprietaire, gestionnaire }: MouvementComptableItem) => {
    if (contrat?.contrat_gestion) return agreementReference(contrat.contrat_gestion);
    const owned = proprietaire
      ? agreements.filter(
          (agreement) =>
            agreement.proprietaire?.id === proprietaire.id &&
            (!gestionnaire || agreement.gestionnaire?.id === gestionnaire.id),
        )
      : [];
    return owned.length === 1 ? agreementReference(owned[0]) : "";
  };

  return {
    asOf: today,
    operations: items.filter((item) => !isBankDeposit(item)).map((item) => toOperation(item, managementOf(item), today)),
    deposits: items.filter(isBankDeposit).map(
      (item): ComptabiliteDeposit => ({
        date: dateOf(item, today),
        amount: item.montant,
        management: { reference: managementOf(item) },
      }),
    ),
  };
}
