import type { ReservationType } from "@/types/reservation";
import type { AdminDashboardData } from "./getAdminDashboard";
import { IncomingRequestsCard } from "./IncomingRequestsCard";
import { LatestReportsCard } from "./LatestReportsCard";
import { STAT_TONES, StatTile } from "./StatTile";
import { TodayReservationsCard } from "./TodayReservationsCard";
import { TypeSummaryCard } from "./TypeSummaryCard";

export interface AdminDashboardLinks {
  pending: string;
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
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 xl:grid-cols-[750fr_384fr]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="grid gap-2 sm:grid-cols-3">
            {data.summaries.map((summary) => (
              <TypeSummaryCard
                key={summary.type}
                summary={summary}
                scopeLabel={data.scopeLabel}
                href={links.pending}
                tone={SUMMARY_TONE[summary.type]}
              />
            ))}
            <StatTile
              label="Permohonan Lintas Fakultas"
              value={data.crossFacultyPendingCount}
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

          <IncomingRequestsCard requests={data.pendingRequests} allHref={links.pending} showType={showType} />

          <TodayReservationsCard reservations={data.todayReservations} allHref={links.reservations} showType={showType} className="flex-1" />
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <LatestReportsCard reports={data.latestReports} allHref={links.reports} className="flex-1" />
        </div>
      </div>
    </div>
  );
}
