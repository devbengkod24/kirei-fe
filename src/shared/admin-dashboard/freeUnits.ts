import type { ReservationRequest } from "@/types/reservation";

/** A bookable unit: a room by its code, or a GOR by its name. */
export interface DashboardUnit {
  name: string;
  isActive: boolean;
}

/** Units an approved reservation is using at `now`; a multi-room request counts each of its slots. */
export function unitsInUse(reservations: ReservationRequest[], now: Date): Set<string> {
  const at = now.getTime();
  const inUse = new Set<string>();
  for (const reservation of reservations) {
    if (reservation.status !== "disetujui") continue;
    const slots = reservation.slots?.length
      ? reservation.slots
      : [{ roomName: reservation.roomName, startsAt: reservation.startsAt, endsAt: reservation.endsAt }];
    for (const slot of slots) {
      if (Date.parse(slot.startsAt) <= at && at < Date.parse(slot.endsAt)) {
        inUse.add(slot.roomName);
        // A GOR request may name the venue in buildingName rather than roomName.
        if (reservation.type === "gor") inUse.add(reservation.buildingName);
      }
    }
  }
  return inUse;
}

/** Active units nobody is using at `now`: what "Kosong sekarang" counts. */
export function freeUnitsNow(units: DashboardUnit[], reservations: ReservationRequest[], now: Date): number {
  const inUse = unitsInUse(reservations, now);
  return units.filter((unit) => unit.isActive && !inUse.has(unit.name)).length;
}
