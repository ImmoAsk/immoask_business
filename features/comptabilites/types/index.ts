import type { ComptabiliteDeposit, ComptabiliteMonthTotals, ComptabiliteOperation } from "./comptabilite_operation";

export type * from "./comptabilite_filters";
export type * from "./comptabilite_kpi";
export type * from "./comptabilite_operation";

/** Everything the accounting page loads: every month of every management contract's books. */
export type ComptabilitesData = {
  /** Today, ISO "YYYY-MM-DD". */
  asOf: string;
  operations: ComptabiliteOperation[];
  deposits: ComptabiliteDeposit[];
};

/** The books the page shows: one month, for one contract or every contract added up. */
export type ComptabilitesBooks = {
  /** Today, or the last day of a past month. */
  asOf: string;
  /** Operations of the month. */
  operations: ComptabiliteOperation[];
  /** Bank deposits of the month, FCFA. */
  deposits: number;
  /** Previous months, oldest first. */
  history: ComptabiliteMonthTotals[];
};
