import type { ReservationTab } from "@/shared/reservation-management/getReservationRequests";
import type { ReservationType } from "@/types/reservation";

export const ADMIN_UNIVERSITAS_ROUTES = {
  dashboard: "/admin/dashboard",
  /** Base paths of the pages with a [tipe] segment; each opens Ruangan. */
  internalReservation: "/admin/reservasi-internal",
  reservations: "/admin/reservasi",
  buildings: "/admin/gedung",
  rooms: "/admin/ruangan",
  vehicles: "/admin/kendaraan",
  users: "/admin/pengguna",
  announcements: "/admin/pengumuman",
} as const;

export function internalReservationRoute(tipe: ReservationType) {
  return `${ADMIN_UNIVERSITAS_ROUTES.internalReservation}/${tipe}`;
}

/** Without a tab it opens Persetujuan. */
export function reservationsRoute(tipe: ReservationType, tab?: ReservationTab) {
  return tab ? `${ADMIN_UNIVERSITAS_ROUTES.reservations}/${tipe}/${tab}` : `${ADMIN_UNIVERSITAS_ROUTES.reservations}/${tipe}`;
}
