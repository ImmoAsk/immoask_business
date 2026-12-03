import type { MapCoordinates } from "@/components/map";
import type { PropertyKind } from "@/components/ui/property_thumbnail";

/** Where the owner lives; "diaspora" owners are abroad and paid by international transfer. "inconnu": not recorded. */
export type ProprietaireProfile = "resident" | "diaspora" | "entreprise" | "inconnu";

/** "actif", or mandate on hold (works, dispute, notice given). */
export type ProprietaireStatus = "actif" | "suspendu";

export type ProprietaireMandateType = "exclusif" | "simple";

/** State of this month's payout ("reversement") of the collected rents. */
export type ProprietaireReversementStatus = "a_jour" | "en_attente" | "planifie";

export type ProprietaireTransferChannel = "virement" | "mobile_money";

/** A property managed under the owner's mandate. */
export type ProprietaireBien = {
  id: string;
  title: string;
  reference: string;
  kind: PropertyKind;
  quartier: string;
  /** Commune, used by the "Commune" filter. */
  city: string;
  /** Null when the property has no position: it is left off the map. */
  coordinates: MapCoordinates | null;
  /** Rentable units in the property. */
  lots: number;
  /** Management contract the property is under. */
  management: { reference: string };
  photoUrl?: string;
};

export type Proprietaire = {
  id: string;
  /** Person or company name. */
  name: string;
  profile: ProprietaireProfile;
  /** City of residence, e.g. "Lomé", "Paris". */
  residence: string;
  email?: string;
  /** International format without spaces, e.g. "+22890123456"; empty when unknown. */
  phone: string;
  status: ProprietaireStatus;
  /** Why the mandate is on hold. */
  statusNote?: string;
  mandate: {
    /** Left out when not recorded. */
    type?: ProprietaireMandateType;
    /** ISO dates "YYYY-MM-DD"; no end date for an open-ended mandate. */
    startDate: string;
    endDate?: string;
    /** Management fee, % of the rents collected. */
    feePercent: number;
  };
  biens: ProprietaireBien[];
  /** Monthly rents for this owner, FCFA. */
  monthlyRevenue: number;
  reversement: {
    status: ProprietaireReversementStatus;
    channel: ProprietaireTransferChannel;
    /** e.g. "Virement Ecobank", "T-Money". */
    label: string;
    /** Date of the latest transfer sent to the owner, if any. */
    lastTransferDate?: string;
    /** Net amount still to pay out this month, FCFA. Left out: rents minus the fee. */
    amountDue?: number;
    /** Date of the next transfer when "planifie". */
    scheduledDate?: string;
  };
};
