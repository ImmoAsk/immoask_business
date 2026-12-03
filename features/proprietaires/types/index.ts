import type { Proprietaire } from "./proprietaire";

export type * from "./proprietaire";
export type * from "./proprietaire_filters";
export type * from "./proprietaire_kpi";

/** Everything the owners page loads. */
export type ProprietairesData = {
  /** Reference day for mandate ends, ISO "YYYY-MM-DD". */
  asOf: string;
  proprietaires: Proprietaire[];
  /** Owners as each management contract alone shows them (its properties, rents and payouts), by contract reference. */
  proprietairesByContract?: Record<string, Proprietaire[]>;
  /** Owners in the previous months, oldest first. */
  ownersHistory: number[];
  /**
   * Owners in the previous months for each management contract, oldest first.
   * An owner with properties under several contracts counts in each, so these do not add up to `ownersHistory`.
   */
  contractOwnersHistory: { management: string; owners: number[] }[];
};
