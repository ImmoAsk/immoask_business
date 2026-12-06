/** Money in (recette) or out (dépense). */
export type ComptabiliteFlow = "recette" | "depense";

export type ComptabiliteIncomeCategory = "loyer" | "caution" | "charges_locatives";
export type ComptabiliteExpenseCategory = "entretien" | "charges_communes" | "autre";
export type ComptabiliteCategory = ComptabiliteIncomeCategory | ComptabiliteExpenseCategory;

/**
 * "regle": received (recette) or paid (dépense);
 * "en_attente": income not received yet; "en_cours": expense committed, not paid yet.
 */
export type ComptabiliteStatus = "regle" | "en_attente" | "en_cours";

export type ComptabiliteOperation = {
  id: string;
  /** Accounting voucher number, e.g. "OP-0305". */
  reference: string;
  /** ISO "YYYY-MM-DD". */
  date: string;
  flow: ComptabiliteFlow;
  category: ComptabiliteCategory;
  description: string;
  /** "—" for an entry without a lease. */
  bien: string;
  /** Management contract whose books carry the operation; empty reference when it cannot be told. */
  management: { reference: string };
  /** Owner and manager whose books carry the operation, when the backend knows them. */
  owner?: string;
  manager?: string;
  /** Tenant or supplier; absent for internal entries. */
  counterparty?: string;
  /** FCFA, always positive; `flow` gives the direction. */
  amount: number;
  status: ComptabiliteStatus;
};

/** Collected money moved to the bank: neither income nor expense. */
export type ComptabiliteDeposit = {
  /** ISO "YYYY-MM-DD". */
  date: string;
  /** FCFA. */
  amount: number;
  management: { reference: string };
};

/** Totals of a past month, ISO "YYYY-MM". */
export type ComptabiliteMonthTotals = {
  month: string;
  income: number;
  expenses: number;
  deposits: number;
};
