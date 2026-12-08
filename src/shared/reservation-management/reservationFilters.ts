import type { ChoiceFilterGroup, ChoiceFilterValue } from "@/components/form/ChoiceFilterForm";
import { isHardCopySubmitted } from "@/shared/reservation/hardCopy";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import type { ReservationTab } from "./requestTabs";

export type ReservationFilterKey = "status" | "hardCopy" | "pemesan";
export type ReservationFilterValue = ChoiceFilterValue<ReservationFilterKey>;

export const DEFAULT_RESERVATION_FILTER: ReservationFilterValue = { status: "semua", hardCopy: "semua", pemesan: "semua" };

const STATUS_GROUP: ChoiceFilterGroup<ReservationFilterKey> = {
  key: "status",
  legend: "Status",
  options: [
    { value: "semua", label: "Semua" },
    { value: "disetujui", label: "Disetujui" },
    { value: "selesai", label: "Selesai" },
    { value: "ditolak", label: "Ditolak" },
  ],
};

const HARD_COPY_GROUP: ChoiceFilterGroup<ReservationFilterKey> = {
  key: "hardCopy",
  legend: "Hard Copy",
  options: [
    { value: "semua", label: "Semua" },
    { value: "sudah", label: "Sudah" },
    { value: "belum", label: "Belum" },
  ],
};

const PEMESAN_GROUP: ChoiceFilterGroup<ReservationFilterKey> = {
  key: "pemesan",
  legend: "Pemesan",
  options: [
    { value: "semua", label: "Semua" },
    { value: "lintas", label: "Lintas fakultas" },
    { value: "sendiri", label: "Fakultas sendiri" },
  ],
};

/** Persetujuan filters on what the admin checks before deciding; Riwayat on the decision. Vehicles have no faculty. */
export function reservationFilterGroups(tipe: ReservationType, tab: ReservationTab): ChoiceFilterGroup<ReservationFilterKey>[] {
  const first = tab === "persetujuan" ? HARD_COPY_GROUP : STATUS_GROUP;
  return tipe === "kendaraan" ? [first] : [first, PEMESAN_GROUP];
}

/** Text the search box looks in: who booked, what, and why. */
const searchText = (reservation: ReservationRequest) =>
  [reservation.borrowerName, reservation.roomName, reservation.purpose, reservation.activity, reservation.trip?.destination]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

export function filterReservations(
  reservations: ReservationRequest[],
  query: string,
  filter: ReservationFilterValue,
): ReservationRequest[] {
  const needle = query.trim().toLowerCase();
  return reservations.filter((reservation) => {
    if (needle && !searchText(reservation).includes(needle)) return false;
    if (filter.status !== "semua" && reservation.status !== filter.status) return false;
    if (filter.hardCopy !== "semua" && isHardCopySubmitted(reservation) !== (filter.hardCopy === "sudah")) return false;
    if (filter.pemesan !== "semua" && Boolean(reservation.isCrossFaculty) !== (filter.pemesan === "lintas")) return false;
    return true;
  });
}
