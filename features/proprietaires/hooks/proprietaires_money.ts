import type { Proprietaire } from "../types";

/** What the owner is still to receive: rents minus the management fee. */
export function netPayout(proprietaire: Proprietaire) {
  return proprietaire.reversement.amountDue ?? Math.round(proprietaire.monthlyRevenue * (1 - proprietaire.mandate.feePercent / 100));
}

export function lotCount(proprietaire: Proprietaire) {
  return proprietaire.biens.reduce((sum, bien) => sum + bien.lots, 0);
}
