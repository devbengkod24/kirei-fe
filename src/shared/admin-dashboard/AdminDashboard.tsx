import type { ReservationType } from "@/types/reservation";
import type { AdminDashboardData } from "./getAdminDashboard";
import { IncomingRequestsCard } from "./IncomingRequestsCard";
import { LatestReportsCard } from "./LatestReportsCard";
import { STAT_TONES, StatTile } from "./StatTile";
import { TodayReservationsCard } from "./TodayReservationsCard";
import { TypeSummaryCard } from "./TypeSummaryCard";

export interface AdminDashboardLinks {
  pending: string;
  /** Kelola Jadwal: where the Ruangan tile goes, to see which rooms are taken when. */
  schedule: string;
  reservations: string;
  reports: string;
}

export interface AdminDashboardProps {
  data: AdminDashboardData;
  links: AdminDashboardLinks;
}

const SUMMARY_TONE: Record<ReservationType, keyof typeof STAT_TONES> = {
  ruangan: "accent",
  gor: "teal",
  kendaraan: "orange",
};

/**
 * Dashboard for Admin Gedung (including Admin Gedung khusus GOR), built around the daily work: what waits for
 * approval, what runs today, and what users reported. The trend chart and user count stay on Admin Universitas.
 */
export function AdminDashboard({ data, links }: AdminDashboardProps) {
  const showType = data.summaries.length > 1;

  return (
    // One three-column grid, so every card edge lines up with a tile above it: the approval queue
    // spans two tiles, the reports sit under the third, today's reservations run across the bottom.
    // Below xl the cards stack in source order, so today's reservations come before the reports on a phone.
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="grid gap-4 sm:grid-cols-3 xl:col-span-3">
        {data.summaries.map((summary) => (
          <TypeSummaryCard
            key={summary.type}
            summary={summary}
            scopeLabel={data.scopeLabel}
            href={summary.type === "ruangan" ? links.schedule : links.pending}
            destination={summary.type === "ruangan" ? "Kelola Jadwal" : undefined}
            tone={SUMMARY_TONE[summary.type]}
          />
        ))}
        <StatTile
          label="Menunggu Persetujuan"
          value={data.pendingRequests.length}
          iconSrc="/icons/admin/stat-today.svg"
          tone={showType ? "orange" : "teal"}
        />
        {!showType && (
          <StatTile
            label="Selesai Hari Ini"
            value={data.checkedInToday}
            iconSrc="/icons/admin/stat-checkin.svg"
            tone="orange"
          />
        )}
      </div>

      <IncomingRequestsCard requests={data.pendingRequests} allHref={links.pending} showType={showType} className="min-w-0 xl:col-span-2" />

      <TodayReservationsCard
        reservations={data.todayReservations}
        allHref={links.reservations}
        showType={showType}
        className="min-w-0 xl:col-span-3"
      />

      <LatestReportsCard reports={data.latestReports} allHref={links.reports} className="min-w-0 xl:col-start-3 xl:row-start-2" />
    </div>
  );
}
