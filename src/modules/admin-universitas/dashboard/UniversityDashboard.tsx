import { IncomingRequestsCard } from "@/shared/admin-dashboard/IncomingRequestsCard";
import { ReservationTrendCard } from "@/shared/admin-dashboard/ReservationTrendCard";
import type { STAT_TONES } from "@/shared/admin-dashboard/StatTile";
import { TodayReservationsCard } from "@/shared/admin-dashboard/TodayReservationsCard";
import { TypeSummaryCard } from "@/shared/admin-dashboard/TypeSummaryCard";
import { UserActivityCard } from "@/shared/admin-dashboard/UserActivityCard";
import { FakultasFilter } from "@/shared/fakultas-filter/FakultasFilter";
import type { Fakultas } from "@/types/fakultas";
import { RESERVATION_TYPES, type ReservationRequest, type ReservationType } from "@/types/reservation";
import { reservationsRoute } from "../routes";
import type { UniversityDashboardData } from "./getUniversityDashboard";

/**
 * There is no page that lists every type at once, so under Semua "see all" opens the type with the
 * most rows in the card; ties, and an empty card, go to rooms. A picked type links to its own page.
 */
function busiestType(requests: ReservationRequest[]): ReservationType {
  const count = (type: ReservationType) => requests.filter((request) => request.type === type).length;
  return RESERVATION_TYPES.reduce((best, type) => (count(type) > count(best) ? type : best));
}

const routesByType = (tab: "persetujuan" | "riwayat") =>
  Object.fromEntries(RESERVATION_TYPES.map((type) => [type, reservationsRoute(type, tab)])) as Record<ReservationType, string>;

const TONE: Record<ReservationType, keyof typeof STAT_TONES> = {
  ruangan: "accent",
  gor: "teal",
  kendaraan: "orange",
};

export interface UniversityDashboardProps {
  data: UniversityDashboardData;
  fakultasOptions: Fakultas[];
  /** The faculty picked in the filter, or null for all faculties. */
  fakultas: Fakultas | null;
}

/** One dashboard for rooms, GOR, and vehicles. The faculty filter narrows only the room figures. */
export function UniversityDashboard({ data, fakultasOptions, fakultas }: UniversityDashboardProps) {
  const scopeLabel = (type: ReservationType) => (type === "ruangan" ? (fakultas?.shortName ?? "Semua fakultas") : "Universitas");
  // The faculty filter narrows only the rooms, so under Semua the lists say why GOR and vehicle rows stay.
  const listNote = fakultas ? `Ruangan: ${fakultas.shortName} · GOR & kendaraan: semua` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <FakultasFilter options={fakultasOptions} value={fakultas?.id ?? null} />
      </div>

      {/* One grid so every card edge lines up: daily work across the full width first, the monthly figures side by side last. */}
      <div className="grid gap-2 xl:grid-cols-3">
        <div className="grid gap-2 sm:grid-cols-3 xl:col-span-3">
          {data.summaries.map((summary) => (
            <TypeSummaryCard
              key={summary.type}
              summary={summary}
              scopeLabel={scopeLabel(summary.type)}
              href={reservationsRoute(summary.type, "persetujuan")}
              tone={TONE[summary.type]}
            />
          ))}
        </div>

        <IncomingRequestsCard
          requests={data.pendingRequests}
          allHref={reservationsRoute(busiestType(data.pendingRequests), "persetujuan")}
          hrefByType={routesByType("persetujuan")}
          types={RESERVATION_TYPES}
          showType
          note={listNote}
          className="min-w-0 xl:col-span-3"
        />

        <TodayReservationsCard
          reservations={data.todayReservations}
          allHref={reservationsRoute(busiestType(data.todayReservations), "riwayat")}
          hrefByType={routesByType("riwayat")}
          types={RESERVATION_TYPES}
          showType
          note={listNote}
          className="min-w-0 xl:col-span-3"
        />

        <ReservationTrendCard
          labels={data.weeklyTrend.labels}
          byType={data.weeklyTrend.byType}
          fakultasLabel={fakultas?.shortName ?? null}
          className="min-w-0 xl:col-span-2"
        />

        <UserActivityCard
          activeUsers={data.userActivity.activeUsers}
          totalUsers={data.userActivity.totalUsers}
          description="Pengguna yang memesan ruangan, GOR, atau kendaraan bulan ini"
          className="min-w-0"
        />
      </div>
    </div>
  );
}
