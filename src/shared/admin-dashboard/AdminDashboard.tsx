import type { ReservationType } from "@/types/reservation";
import type { AdminDashboardData } from "./getAdminDashboard";
import { IncomingRequestsCard } from "./IncomingRequestsCard";
import { LatestReportsCard } from "./LatestReportsCard";
import { ReservationTrendCard } from "./ReservationTrendCard";
import { STAT_TONES, StatTile } from "./StatTile";
import { TodayReservationsCard } from "./TodayReservationsCard";
import { TypeSummaryCard } from "./TypeSummaryCard";
import { UserActivityCard } from "./UserActivityCard";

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
 * Shared dashboard for Admin Gedung (including Admin Gedung khusus GOR): shares visual cards
 * (`TypeSummaryCard`, `ReservationTrendCard`, `TodayReservationsCard`, `UserActivityCard`) with Admin Universitas.
 */
export function AdminDashboard({ data, links }: AdminDashboardProps) {
  const showType = data.summaries.length > 1;
  const activityNoun =
    data.managedTypes.includes("gor") && data.managedTypes.includes("ruangan")
      ? "ruangan atau GOR"
      : data.managedTypes.includes("gor")
        ? "GOR"
        : "ruangan";

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">
        Cakupan kelola: <span className="font-medium text-ink">{data.scopeLabel}</span>. Permohonan peminjam &amp; lintas fakultas masuk ke Kelola Reservasi.
      </p>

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

          <ReservationTrendCard
            labels={data.weeklyTrend.labels}
            byType={data.weeklyTrend.byType}
            types={data.managedTypes}
            scopeLabel={data.scopeLabel}
          />

          <IncomingRequestsCard requests={data.pendingRequests} allHref={links.pending} showType={showType} />

          <TodayReservationsCard reservations={data.todayReservations} allHref={links.reservations} showType={showType} className="flex-1" />
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <UserActivityCard
            activeUsers={data.userActivity.activeUsers}
            totalUsers={data.userActivity.totalUsers}
            description={`Pengguna yang memesan ${activityNoun} bulan ini`}
          />

          <LatestReportsCard reports={data.latestReports} allHref={links.reports} className="flex-1" />
        </div>
      </div>
    </div>
  );
}
