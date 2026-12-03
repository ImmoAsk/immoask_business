import { agreementReference, assignedProperties } from "@/features/management_agreements/hooks/management_agreements_mapper";
import type { ManagementAgreementItem } from "@/lib/api/management_agreements/management_agreements.types";
import { RESERVATION_STATUT_VALUES, type ReservationItem } from "@/lib/api/reservations/reservations.types";
import type { Reservation, ReservationsData, ReservationStatus } from "../types";
import { stayNights } from "./reservations_stay";

const STATUS_BY_STATUT: Record<number, ReservationStatus> = {
  [RESERVATION_STATUT_VALUES.Nouvelle]: "nouvelle",
  [RESERVATION_STATUT_VALUES.EnCours]: "en_cours",
  [RESERVATION_STATUT_VALUES.Effectuee]: "effectuee",
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Appartement N°6122 · Adidogomé"; the property title replaces a missing category (titles are often empty). */
function propertyLabel({ propriete }: ReservationItem) {
  const name = propriete.categorie_propriete?.denomination?.trim() || propriete.titre?.trim() || "Bien";
  const quartier = propriete.quartier?.denomination?.trim();
  return `${capitalize(name)} N°${propriete.nuo}${quartier ? ` · ${quartier}` : ""}`;
}

/** A backend reservation as the reservations screen shows it; `agreement` is the property's management agreement. */
export function toReservation(item: ReservationItem, agreement?: ManagementAgreementItem): Reservation {
  const { propriete, client } = item;
  const arrival = item.date_arrive.slice(0, 10);
  const departure = item.date_depart.slice(0, 10);
  // The backend stores no total: nights × the property's current nightly price.
  const amount = stayNights({ arrival, departure }) * (propriete.nuitee ?? 0);
  return {
    id: item.id,
    reference: `RS-${item.id.padStart(4, "0")}`,
    property: propertyLabel(item),
    owner: item.proprietaire?.name ?? agreement?.proprietaire?.name ?? "—",
    manager: agreement?.gestionnaire?.name ?? "—",
    management: { reference: agreement ? agreementReference(agreement) : "" },
    tenant: {
      name: item.fullname_reservateur?.trim() || client?.name || "—",
      phone: item.phone_reservateur?.trim() || client?.phone || "",
    },
    arrival,
    departure,
    pickup: item.pickup_place?.trim() || "Non précisé",
    amount,
    // Agency commission applies when the agreement is paid as a percentage.
    commission: Math.round((amount * (agreement?.taux_gestion ?? 0)) / 100),
    status: STATUS_BY_STATUT[item.statut ?? RESERVATION_STATUT_VALUES.Nouvelle] ?? "nouvelle",
  };
}

export function toReservationsData(
  items: ReservationItem[],
  agreements: ManagementAgreementItem[],
  today: string,
): ReservationsData {
  const byProperty = new Map<string, ManagementAgreementItem>();
  for (const agreement of agreements) {
    for (const { propriete } of assignedProperties(agreement)) byProperty.set(propriete.id, agreement);
  }
  return {
    asOf: today,
    reservations: items.map((item) => toReservation(item, byProperty.get(item.propriete.id))),
    // The backend keeps no history of new reservations: the card shows the current count only.
    newHistory: [],
  };
}
