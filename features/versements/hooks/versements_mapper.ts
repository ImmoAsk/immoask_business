import { agreementReference } from "@/features/management_agreements/hooks/management_agreements_mapper";
import type { VersementsContratItem } from "@/lib/api/versements/versements.types";
import type { Versement, VersementCurrency, VersementMethod, VersementsData, VersementType } from "../types";

// The backend stores the method, type and currency as free text: they are recognised by keyword, accents and case ignored.

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function toMethod(text: string): VersementMethod {
  const value = normalize(text);
  if (/mobile|money|flooz|mixx|moov|yas/.test(value)) return "mobile_money";
  if (/virement|banc|banque|bank/.test(value)) return "virement";
  return "autre";
}

function toType(text: string): VersementType {
  const value = normalize(text);
  if (value.includes("loyer")) return "loyer";
  if (value.includes("caution")) return "caution";
  if (value.includes("service")) return "service";
  return "autre";
}

/** "XOF" and "CFA" are FCFA, the default currency. */
function toCurrency(text: string): VersementCurrency {
  const value = normalize(text);
  if (/eur|€/.test(value)) return "EUR";
  if (/usd|dollar|\$/.test(value)) return "USD";
  return "FCFA";
}

/** "IBAN •••• 4821"; only transfers go to the agreement's bank account. */
function accountOf(contract: VersementsContratItem, method: VersementMethod) {
  const iban = contract.compte_bancaire_iban?.replace(/\s/g, "");
  return method === "virement" && iban ? `IBAN •••• ${iban.slice(-4)}` : "";
}

function toVersement(contract: VersementsContratItem, deposit: VersementsContratItem["depots_bancaires"][number]): Versement {
  const method = toMethod(deposit.moyen_depot);
  const file = deposit.piece_jointe?.trim();
  return {
    id: deposit.id,
    reference: `VS-${deposit.id.padStart(4, "0")}`,
    management: {
      reference: agreementReference(contract),
      owner: contract.proprietaire?.name ?? "—",
      manager: contract.gestionnaire?.name ?? "—",
      property: contract.observation?.trim() || "—",
    },
    type: toType(deposit.type_depot),
    amount: deposit.montant,
    currency: toCurrency(deposit.devise),
    method,
    account: accountOf(contract, method),
    transactionRef: deposit.reference_transaction?.trim() || "—",
    date: deposit.date_depot.slice(0, 10),
    attachment: file ? { name: file.split("/").pop() ?? file } : null,
  };
}

export function toVersementsData(contracts: VersementsContratItem[], today: string): VersementsData {
  return {
    asOf: today,
    versements: contracts.flatMap((contract) => contract.depots_bancaires.map((deposit) => toVersement(contract, deposit))),
    // The card shows the current count only, as it also follows the header's contract and period.
    history: [],
  };
}
