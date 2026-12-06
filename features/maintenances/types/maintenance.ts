/** Workflow of a request: "nouvelle" (to handle) → "en_traitement" (work under way) → "resolue". */
export type MaintenanceStatus = "nouvelle" | "en_traitement" | "resolue";

export type MaintenanceCategory = "plomberie" | "electricite" | "climatisation" | "serrurerie" | "peinture" | "toiture" | "autre";

/** A repair request on a managed property. */
export type Maintenance = {
  id: string;
  /** "MT-0201" */
  reference: string;
  description: string;
  category: MaintenanceCategory;
  /** "Appartement A4 · Résidence Les Palmiers" */
  property: string;
  /** Owner and manager of the property, when the backend knows them. Phones in the format stored by the backend. */
  owner?: { name: string; phone?: string };
  manager?: { name: string; phone?: string };
  /** The property's management agreement; empty reference when it has none. */
  management: { reference: string };
  /** ISO "YYYY-MM-DD". */
  createdAt: string;
  status: MaintenanceStatus;
};
