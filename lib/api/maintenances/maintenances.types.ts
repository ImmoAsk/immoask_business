// Maintenance requests raised by tenants on properties.
import type { User } from "../accounts/accounts.types";
import type { Categorie_propriete, Propriete } from "../properties/properties.types";
import type { ID, Quartier } from "../shared/shared.types";

export type Maintenance = {
  id: ID;
  propriete: Propriete;
  locataire: User;
  /** Owner of the property. */
  proprietaire: User | null;
  /** Manager of the property. */
  gestionnaire: User | null;
  categorie: string;
  description: string | null;
  created_at: string | null;
  statut: number;
  observations: string | null;
  /** Pictures of the issue, as stored by the backend (a single string). */
  images: string;
};

// ─── Query results ─────────────────────────────────────────────────────────

/**
 * `Maintenance.statut` values: 0 = new, 1 = work in progress, 2 = resolved.
 * Only the statuses listed here are requested.
 */
export const MAINTENANCE_STATUT_VALUES = { Nouvelle: 0, EnTraitement: 1, Resolue: 2 } as const;

/** The fields selected by GET_MAINTENANCES_BY_USER_QUERY. */
export type MaintenanceItem = Pick<
  Maintenance,
  "id" | "categorie" | "description" | "created_at" | "statut"
> & {
  proprietaire: Pick<User, "id" | "name" | "phone"> | null;
  gestionnaire: Pick<User, "id" | "name" | "phone"> | null;
  propriete: Pick<Propriete, "id" | "titre" | "nuo"> & {
    categorie_propriete: Pick<Categorie_propriete, "id" | "denomination"> | null;
    quartier: Pick<Quartier, "id" | "denomination"> | null;
  };
};

/** Variables of `getMaintenancesByKeyWords`: `statut` is required, no user id is sent for the super admin. */
export type MaintenancesFilters = {
  statut: number;
  user_id?: number;
  proprietaire_id?: number;
  gestionnaire_id?: number;
};
