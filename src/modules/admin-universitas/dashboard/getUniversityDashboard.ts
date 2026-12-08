import { connection } from "next/server";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { toWibDateKey } from "@/lib/date";
import { MOCK_UNIVERSITY_USER_ACTIVITY, MOCK_WEEKLY_TREND_BY_TYPE } from "@/mocks/admin-dashboard";
import { MOCK_BUILDINGS, MOCK_VEHICLES } from "@/mocks/facilities";
import { buildFacilityRequestsMock, buildReservationsMock } from "@/mocks/reservations";
import { mockRoomsInScope } from "@/mocks/rooms";
import { BORROWER_ACCOUNTS, liveDashboardScope, type LiveDashboardScope } from "@/shared/admin-dashboard/getAdminDashboard";
import type { WeeklyCounts } from "@/shared/admin-dashboard/ReservationTrendCard";
import type { TypeSummary } from "@/shared/admin-dashboard/TypeSummaryCard";
import type { AdminScope } from "@/shared/admin-scope";
import { isGorBuilding } from "@/shared/facilities/buildingKind";
import { runsOnDay } from "@/shared/reservation-store/liveDashboard";
import { RESERVATION_TYPES, type ReservationRequest, type ReservationType } from "@/types/reservation";

export type { TypeSummary, WeeklyCounts };

export interface UniversityDashboardData {
  summaries: TypeSummary[];
  weeklyTrend: { labels: string[]; byType: Record<ReservationType, WeeklyCounts> };
  /** Requests of every type waiting for a decision, soonest first. */
  pendingRequests: ReservationRequest[];
  todayReservations: ReservationRequest[];
  userActivity: { activeUsers: number; totalUsers: number };
  live?: LiveDashboardScope;
}

/**
 * Everything admin universitas oversees. The faculty filter narrows only the room figures:
 * GOR and vehicles belong to the university, not to a faculty.
 */
export async function getUniversityDashboard(scope: AdminScope): Promise<UniversityDashboardData> {
  await connection();
  // TODO: replace with the orval client for the admin universitas dashboard (no-store, filtered by scope).
  const now = new Date();
  const todayKey = toWibDateKey(now);
  const rooms = mockRoomsInScope(scope);
  const roomCodes = new Set(rooms.map((room) => room.code));
  const gorBuildings = MOCK_BUILDINGS.filter(isGorBuilding);
  // The "empty" data mode starts from zero; the dashboard then counts what was made in the browser.
  const seeded = (await getDataMode()) === "sample";
  const requests = seeded
    ? [...buildReservationsMock(now).filter((request) => roomCodes.has(request.roomName)), ...buildFacilityRequestsMock(now)]
    : [];
  const noTrend = { succeeded: [0, 0, 0, 0], cancelled: [0, 0, 0, 0] };
  const ofType = (type: ReservationType) => requests.filter((request) => request.type === type);
  const isToday = (request: ReservationRequest) =>
    runsOnDay(request, todayKey) && (request.status === "disetujui" || request.status === "selesai");

  const units: Record<ReservationType, { active: number; total: number }> = {
    ruangan: { active: rooms.filter((room) => room.isActive).length, total: rooms.length },
    gor: { active: gorBuildings.filter((building) => building.isActive !== false).length, total: gorBuildings.length },
    kendaraan: {
      active: MOCK_VEHICLES.filter((vehicle) => vehicle.isActive).reduce((sum, vehicle) => sum + vehicle.unitCount, 0),
      total: MOCK_VEHICLES.reduce((sum, vehicle) => sum + vehicle.unitCount, 0),
    },
  };

  // The mock has one trend for all rooms; a faculty without rooms gets none.
  const roomTrend = seeded && rooms.length > 0 ? MOCK_WEEKLY_TREND_BY_TYPE.ruangan : noTrend;

  return {
    summaries: RESERVATION_TYPES.map((type) => ({
      type,
      today: ofType(type).filter(isToday).length,
      pending: ofType(type).filter((request) => request.status === "menunggu_persetujuan").length,
      activeUnits: units[type].active,
      totalUnits: units[type].total,
    })),
    weeklyTrend: {
      labels: MOCK_WEEKLY_TREND_BY_TYPE.labels,
      byType: {
        ruangan: roomTrend,
        gor: seeded ? MOCK_WEEKLY_TREND_BY_TYPE.gor : noTrend,
        kendaraan: seeded ? MOCK_WEEKLY_TREND_BY_TYPE.kendaraan : noTrend,
      },
    },
    pendingRequests: requests
      .filter((request) => request.status === "menunggu_persetujuan")
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    todayReservations: requests.filter(isToday).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    userActivity: seeded ? MOCK_UNIVERSITY_USER_ACTIVITY : { activeUsers: 0, totalUsers: BORROWER_ACCOUNTS },
    ...(seeded ? {} : { live: liveDashboardScope(scope, now) }),
  };
}
