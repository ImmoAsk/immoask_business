// Tenants ("locataires"): the link between an owner, a tenant account and the property rented.
import type { User } from "../accounts/accounts.types";
import type { LocataireContratItem } from "../locataires/locataires.types";
import type { Propriete } from "../properties/properties.types";
import type { EncaissementItem } from "../rent_collections/rent_collections.types";
import type { ID } from "../shared/shared.types";

export type Locataire = {
  id: ID;
  date_creation: string | null;
  propriete: Propriete | null;
  proprietaire: User;
  /** The tenant's user account. */
  locataire: User;
  /** Occupation. */
  metier: string | null;
  statut: number | null;
};

// ─── Query results ─────────────────────────────────────────────────────────


/**
 * A tenant as `getLocataireByUser` returns it: one row per tenant (`locataire`), from their latest running lease
 * (by `date_debut`), with the payments recorded on that lease.
 */
export type LocataireItem = {
  /** The tenant's user account (`Contrat.locataire`). */
  locataire: NonNullable<LocataireContratItem["locataire"]>;
  /** Latest running lease of the tenant: rent, property, management agreement. */
  contrat: LocataireContratItem;
  /** `contrat.date_debut`, the tenant's move-in date for this lease. */
  date_debut: string;
  /** Payments of `contrat` (`getEncaissementsByUser` with `contrat_id`), every status, oldest first. */
  encaissements: EncaissementItem[];
  /** Latest received payment that has a receipt file (`recu`), or null. */
  dernier_recu: EncaissementItem | null;
};
