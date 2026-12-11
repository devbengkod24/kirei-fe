import { Card } from "@/components/ui/Card";
import { formatDateLongWIB, formatDayRangeWIB, formatTimeRangeWIB } from "@/lib/date";
import type { ReservationRecord } from "@/types/reservation";
import { ReservationStatusBadge } from "@/shared/reservation/ReservationStatusBadge";
import { tripText } from "@/shared/reservation/vehicleTrip";

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <dt className="text-primary">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

/** The driver shows once a trip is approved; until the admin assigns one it says so. */
export const hasDriverInfo = (reservation: ReservationRecord) =>
  reservation.type === "kendaraan" && (reservation.status === "disetujui" || reservation.status === "selesai");

const hasManySlots = (reservation: ReservationRecord) => (reservation.slots?.length ?? 0) > 1;

/** Date on top, time below. Vehicles are booked by whole days, and a multi-room booking lists its times per room. */
function When({ reservation }: { reservation: ReservationRecord }) {
  if (reservation.type === "kendaraan") {
    return <p className="text-sm font-semibold text-primary">{formatDayRangeWIB(reservation.startsAt, reservation.endsAt)}</p>;
  }
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-semibold text-primary">{formatDateLongWIB(reservation.startsAt)}</p>
      {!hasManySlots(reservation) && (
        <p className="text-xs text-muted tabular-nums">{formatTimeRangeWIB(reservation.startsAt, reservation.endsAt)}</p>
      )}
    </div>
  );
}

export interface ActiveReservationCardProps {
  reservation: ReservationRecord;
  /** Name and email of who booked it. Off on a borrower's own list, where it is always themselves. */
  showBooker?: boolean;
}

export function ActiveReservationCard({ reservation, showBooker = true }: ActiveReservationCardProps) {
  const slots = reservation.slots ?? [];

  return (
    <Card as="article" className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <When reservation={reservation} />
        <ReservationStatusBadge status={reservation.status} size="sm" />
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 text-xs">
        {/* There is only one GOR, so naming it adds nothing. */}
        {reservation.type !== "gor" && (
          <Field label="Dipinjam">
            {slots.length > 1 ? (
              <ul className="flex flex-col gap-0.5 tabular-nums">
                {slots.map((slot) => (
                  <li key={`${slot.roomName}-${slot.startsAt}-${slot.endsAt}`}>
                    {slot.roomName} <span className="text-muted">({formatTimeRangeWIB(slot.startsAt, slot.endsAt)})</span>
                  </li>
                ))}
              </ul>
            ) : (
              reservation.unitName
            )}
          </Field>
        )}
        <Field label="Keperluan">{reservation.purpose}</Field>
        {reservation.trip && (
          <>
            <Field label="Tujuan">{reservation.trip.destination}</Field>
            <Field label="Perjalanan">{tripText(reservation.trip)}</Field>
          </>
        )}
        {hasDriverInfo(reservation) && (
          <>
            <Field label="Nama Sopir">{reservation.driver?.name ?? "Belum ditentukan"}</Field>
            <Field label="No HP Sopir">
              {reservation.driver ? (
                <a href={`tel:${reservation.driver.phone}`} className="text-primary underline-offset-2 hover:underline">
                  {reservation.driver.phone}
                </a>
              ) : (
                "Belum ditentukan"
              )}
            </Field>
          </>
        )}
        {showBooker && (
          <>
            <Field label="Nama Pemesan">{reservation.bookerName}</Field>
            <Field label="Email">{reservation.bookerEmail}</Field>
          </>
        )}
      </dl>
    </Card>
  );
}
