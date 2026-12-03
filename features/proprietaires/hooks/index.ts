export { isMandateEndingSoon, MANDATE_END_WINDOW_DAYS } from "./proprietaires_dates";
export { lotCount, netPayout } from "./proprietaires_money";
export { toProprietairesData } from "./proprietaires_mapper";
export { useProprietairesData } from "./use_proprietaires_data";
export type { UseProprietairesDataResult } from "./use_proprietaires_data";
export { computeProprietairesKpis, useProprietairesKpis } from "./use_proprietaires_kpis";
export {
  communeOptions,
  countActiveFilters,
  DEFAULT_PROPRIETAIRE_FILTERS,
  matchesQuickFilter,
  PROPRIETAIRE_PAGE_SIZES,
  useProprietairesList,
} from "./use_proprietaires_list";
export type { UseProprietairesListResult } from "./use_proprietaires_list";
export { useProprietairesSelection } from "./use_proprietaires_selection";
export type { UseProprietairesSelectionResult } from "./use_proprietaires_selection";
export { useProprietairesInScope } from "./use_proprietaires_scope";
