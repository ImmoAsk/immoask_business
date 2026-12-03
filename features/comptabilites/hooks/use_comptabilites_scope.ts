"use client";

import { useWorkspaceScope } from "@/features/workspace/hooks";
import type { ComptabilitesBooks, ComptabilitesData } from "../types";

/** Months before the one shown, for the trends and the 12-month chart. */
const PREVIOUS_MONTHS = 11;

/** The `count` months before `month` ("YYYY-MM"), oldest first. */
function monthsBefore(month: string, count: number) {
  const [year, number] = month.split("-").map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, number - 1 - (count - index), 1)).toISOString().slice(0, 7),
  );
}

const total = (entries: { amount: number }[]) => entries.reduce((sum, entry) => sum + entry.amount, 0);

/**
 * The books of the header's management contract (or every contract's) and month (or the month in progress).
 * Operations, previous months and bank deposits all follow the same selection, so the cards, charts and table agree.
 */
export function useComptabilitesInScope(data: ComptabilitesData): ComptabilitesBooks {
  const scope = useWorkspaceScope();
  // A past month is read as of its last day.
  const asOf = scope.period && scope.period.end < data.asOf ? scope.period.end : data.asOf;
  const month = asOf.slice(0, 7);

  const operations = data.operations.filter((operation) => scope.matchesContract(operation.management.reference));
  const deposits = data.deposits.filter((deposit) => scope.matchesContract(deposit.management.reference));
  const during = <T extends { date: string }>(entries: T[], isoMonth: string) =>
    entries.filter((entry) => entry.date.startsWith(isoMonth));

  return {
    asOf,
    operations: during(operations, month),
    deposits: total(during(deposits, month)),
    history: monthsBefore(month, PREVIOUS_MONTHS).map((previous) => {
      const entries = during(operations, previous);
      return {
        month: previous,
        income: total(entries.filter((operation) => operation.flow === "recette")),
        expenses: total(entries.filter((operation) => operation.flow === "depense")),
        deposits: total(during(deposits, previous)),
      };
    }),
  };
}
