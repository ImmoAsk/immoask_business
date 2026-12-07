// Organisation statistics and BI used by the dashboard.
import type { InventaireItem } from "../inventaires/inventaires.types";
import type { Organisation } from "../accounts/accounts.types";
import type { Propriete } from "../properties/properties.types";
import type { MaintenanceItem } from "../maintenances/maintenances.types";
import type { ManagementAgreementItem } from "../management_agreements/management_agreements.types";
import type { RentAgreementItem } from "../rent_agreements/rent_agreements.types";
import type { EncaissementItem } from "../rent_collections/rent_collections.types";
import type { ID } from "../shared/shared.types";
import type { VersementsContratItem } from "../versements/versements.types";

/** Number of properties of an organisation per business line. */
export type CountsOrg = {
  sejour: number | null;
  acquisition: number | null;
  entreprise: number | null;
  logement: number | null;
};

export type ProprieteOrg = {
  id: ID;
  super_categorie: string | null;
};

export type StatisticsPayload = {
  organisation: Organisation | null;
  statistics: CountsOrg | null;
  proprietes: (Propriete | null)[] | null;
};

export type PropertyCategoryStats = {
  id: number | null;
  denomination: string | null;
  total: number | null;
};

export type ImmoAskBI = {
  /** Resolved by a backend method (`@method`). */
  minCountByTownPropertyUsage: string | null;
};

// ─── Dashboard sources ──────────────────────────────────────────────────────

/** Everything the dashboard is computed from, for the signed-in user (each list already scoped by role). */
export type DashboardSources = {
  agreements: ManagementAgreementItem[];
  leases: RentAgreementItem[];
  encaissements: EncaissementItem[];
  versements: VersementsContratItem[];
  maintenances: MaintenanceItem[];
  inventaires: InventaireItem[];
};
