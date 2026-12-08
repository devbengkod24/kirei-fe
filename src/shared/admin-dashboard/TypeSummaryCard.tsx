import Image from "next/image";
import Link from "next/link";
import { STAT_CARD, StatIcon, type STAT_TONES } from "@/shared/admin-dashboard/StatTile";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import type { ReservationType } from "@/types/reservation";

const TYPE_ICON: Record<ReservationType, string> = {
  ruangan: "/icons/nav/manage-rooms.svg",
  gor: "/icons/nav/manage-buildings.svg",
  kendaraan: "/icons/nav/manage-vehicles.svg",
};

export interface TypeSummary {
  type: ReservationType;
  /** Approved or finished reservations that start today. */
  today: number;
  /** Requests still waiting for a decision, any date. */
  pending: number;
  activeUnits: number;
  totalUnits: number;
  /**
   * Active units nobody is using right now. When set (Admin Gedung) the card shows "Kosong sekarang" in place of
   * "Tersedia", and leaves "Menunggu" to its own tile.
   */
  freeNow?: number;
}

export interface TypeSummaryCardProps {
  summary: TypeSummary;
  /** Shown after the type, e.g. "FIK", "Universitas", or "Gedung H". */
  scopeLabel: string;
  href: string;
  /** Where `href` goes, read out after the figures; defaults to the type's Kelola Reservasi. */
  destination?: string;
  tone: keyof typeof STAT_TONES;
}

/** One reservation type at a glance; the whole card is a link, by default to its Kelola Reservasi. */
export function TypeSummaryCard({ summary, scopeLabel, href, destination, tone }: TypeSummaryCardProps) {
  const label = RESERVATION_TYPE_LABEL[summary.type];
  const opens = destination ?? `Kelola Reservasi ${label}`;
  const showsFree = summary.freeNow !== undefined;
  const ariaLabel = showsFree
    ? `${label}, ${scopeLabel}: ${summary.today} reservasi hari ini, ${summary.freeNow} dari ${summary.totalUnits} kosong sekarang. Buka ${opens}.`
    : `${label}, ${scopeLabel}: ${summary.today} reservasi hari ini, ${summary.pending} menunggu persetujuan. Buka ${opens}.`;

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`group flex flex-col gap-3 transition-colors hover:border-primary ${STAT_CARD}`}
    >
      <span className="flex items-center gap-2 text-sm font-medium text-ink">
        <StatIcon src={TYPE_ICON[summary.type]} tone={tone} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{label}</span>
          <span className="truncate text-xs font-normal text-muted">{scopeLabel}</span>
        </span>
        <Image src="/icons/chevron-right-all.svg" alt="" width={5} height={8} className="shrink-0 opacity-60 group-hover:opacity-100" />
      </span>
      <dl aria-hidden="true" className={`grid gap-2 ${showsFree ? "grid-cols-2" : "grid-cols-3"}`}>
        <div className="flex flex-col-reverse gap-1">
          <dt className="text-xs text-muted">Hari ini</dt>
          <dd className="text-2xl leading-6 font-semibold text-ink">{summary.today}</dd>
        </div>
        {!showsFree && (
          <div className="flex flex-col-reverse gap-1">
            <dt className="text-xs text-muted">Menunggu</dt>
            <dd className="text-2xl leading-6 font-semibold text-ink">{summary.pending}</dd>
          </div>
        )}
        <div className="flex flex-col-reverse gap-1">
          <dt className="text-xs text-muted">{showsFree ? "Kosong sekarang" : "Tersedia"}</dt>
          <dd className="flex items-end gap-0.5 text-ink">
            <span className="text-2xl leading-6 font-semibold">{showsFree ? summary.freeNow : summary.activeUnits}</span>
            <span className="text-xs leading-4 text-muted">/{summary.totalUnits}</span>
          </dd>
        </div>
      </dl>
    </Link>
  );
}
