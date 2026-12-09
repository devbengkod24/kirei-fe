import Image from "next/image";
import Link from "next/link";
import { MaskIcon } from "@/components/ui/MaskIcon";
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
  /** Fills the card with primary, to set the main type apart from the others. */
  highlighted?: boolean;
}

/** One reservation type at a glance; the whole card is a link, by default to its Kelola Reservasi. */
export function TypeSummaryCard({ summary, scopeLabel, href, destination, tone, highlighted = false }: TypeSummaryCardProps) {
  const label = RESERVATION_TYPE_LABEL[summary.type];
  const opens = destination ?? `Kelola Reservasi ${label}`;
  const showsFree = summary.freeNow !== undefined;
  const ariaLabel = showsFree
    ? `${label}, ${scopeLabel}: ${summary.today} reservasi hari ini, ${summary.freeNow} dari ${summary.totalUnits} kosong sekarang. Buka ${opens}.`
    : `${label}, ${scopeLabel}: ${summary.today} reservasi hari ini, ${summary.pending} menunggu persetujuan. Buka ${opens}.`;

  const muted = highlighted ? "text-primary-tint" : "text-muted";
  const figure = `flex flex-col-reverse gap-1 rounded-xl p-2.5 ${highlighted ? "bg-on-primary/10" : "bg-page"}`;

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`group flex flex-col gap-4 transition-transform hover:-translate-y-0.5 ${STAT_CARD} ${
        highlighted ? "bg-primary! text-on-primary" : "text-ink"
      }`}
    >
      <span className="flex items-center gap-2.5">
        {highlighted ? (
          <span className="flex size-7 shrink-0 items-center justify-center text-on-primary">
            <MaskIcon src={TYPE_ICON[summary.type]} size={24} />
          </span>
        ) : (
          <StatIcon src={TYPE_ICON[summary.type]} tone={tone} />
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[19px] leading-6 font-semibold">{label}</span>
          <span className={`truncate text-xs leading-4 ${muted}`}>{scopeLabel}</span>
        </span>
        <Image
          src="/icons/chevron-right-all.svg"
          alt=""
          width={5}
          height={8}
          className={`shrink-0 opacity-60 group-hover:opacity-100 ${highlighted ? "brightness-0 invert" : ""}`}
        />
      </span>
      <dl aria-hidden="true" className={`grid gap-2 ${showsFree ? "grid-cols-2" : "grid-cols-3"}`}>
        <div className={figure}>
          <dt className={`text-xs ${muted}`}>Hari ini</dt>
          <dd className="text-2xl leading-6 font-semibold">{summary.today}</dd>
        </div>
        {!showsFree && (
          <div className={figure}>
            <dt className={`text-xs ${muted}`}>Menunggu</dt>
            <dd className="text-2xl leading-6 font-semibold">{summary.pending}</dd>
          </div>
        )}
        <div className={figure}>
          <dt className={`text-xs ${muted}`}>{showsFree ? "Kosong sekarang" : "Tersedia"}</dt>
          <dd className="flex items-end gap-0.5">
            <span className="text-2xl leading-6 font-semibold">{showsFree ? summary.freeNow : summary.activeUnits}</span>
            <span className={`text-xs leading-4 ${muted}`}>/{summary.totalUnits}</span>
          </dd>
        </div>
      </dl>
    </Link>
  );
}
