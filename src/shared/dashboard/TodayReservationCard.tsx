import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { formatDateWIB, formatTimeRangeWIB } from "@/lib/date";
import type { ReservationSummary } from "@/types/reservation";
import { ReservationStatusBadge } from "@/shared/reservation/ReservationStatusBadge";

export interface TodayReservationCardProps {
  reservation: ReservationSummary | null;
  detailHref: string;
  createHref: string;
  className?: string;
}

function Detail({ iconSrc, label, children }: { iconSrc: string; label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <Image src={iconSrc} alt="" width={14} height={14} />
      <span className="sr-only">{label}:</span>
      {children}
    </li>
  );
}

export function TodayReservationCard({ reservation, detailHref, createHref, className = "" }: TodayReservationCardProps) {
  return (
    <Card as="section" aria-labelledby="today-reservation-title" className={`flex flex-col gap-3 p-4 ${className}`}>
      <div className="flex items-center gap-2">
        <Image src="/icons/reservation.svg" alt="" width={20} height={20} />
        <h2 id="today-reservation-title" className="text-base font-semibold">
          Reservasi Hari Ini
        </h2>
      </div>

      {reservation ? (
        // The whole box opens the list, so the link has room on narrow columns.
        <Link
          href={detailHref}
          className="flex flex-col gap-2.5 rounded-xl bg-page p-3 transition-colors hover:bg-primary-soft"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-primary">{formatDateWIB(reservation.startsAt)}</p>
            <ReservationStatusBadge status={reservation.status} size="sm" />
          </div>
          <ul className="flex flex-col gap-1.5 text-xs">
            <Detail iconSrc="/icons/clock.svg" label="Waktu">
              <span className="tabular-nums">{formatTimeRangeWIB(reservation.startsAt, reservation.endsAt)}</span>
            </Detail>
            <Detail iconSrc="/icons/building.svg" label="Gedung">
              {reservation.buildingName}
            </Detail>
            <Detail iconSrc="/icons/room.svg" label="Ruangan">
              {reservation.roomName}
            </Detail>
          </ul>
          <span className="inline-flex items-center gap-1.5 self-end text-[11px] text-primary">
            Lihat detail
            <Image src="/icons/chevron-right-all.svg" alt="" width={4} height={6} />
          </span>
        </Link>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="text-xs text-muted">Belum ada reservasi untuk hari ini.</p>
          <Link href={createHref} className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline-offset-4 hover:underline">
            Buat reservasi
          </Link>
        </div>
      )}
    </Card>
  );
}
