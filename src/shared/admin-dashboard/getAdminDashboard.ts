import { connection } from "next/server";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { toWibDateKey } from "@/lib/date";
import { MOCK_USER_ACTIVITY, MOCK_WEEKLY_TREND, MOCK_WEEKLY_TREND_BY_TYPE } from "@/mocks/admin-dashboard";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { buildReportsMock } from "@/mocks/reports";
import { buildFacilityRequestsMock, buildReservationsMock } from "@/mocks/reservations";
import { mockRoomsInScope } from "@/mocks/rooms";
import { MOCK_ACCOUNTS } from "@/mocks/user";
import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import { isGorBuilding, isRoomBuilding } from "@/shared/facilities/buildingKind";
import type { LiveRoomScope } from "@/shared/reservation-store/liveDashboard";
import type { UserReport } from "@/types/report";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import type { WeeklyCounts } from "./ReservationTrendCard";
import type { TypeSummary } from "./TypeSummaryCard";

/** Demo accounts that can book: the "total pengguna" of the "empty" data mode. */
export const BORROWER_ACCOUNTS = MOCK_ACCOUNTS.filter((user) => user.role === "organisasi" || user.role === "dosen").length;

const NO_TREND: WeeklyCounts = { succeeded: [0, 0, 0, 0], cancelled: [0, 0, 0, 0] };

/** Set in the "empty" data mode: the dashboard then counts the requests made in the browser. */
export interface LiveDashboardScope {
  /** ISO 8601 server time, so server and browser agree on "today". */
  now: string;
  types: ReservationType[];
  rooms: LiveRoomScope;
  gorNames: string[];
}

/** Buildings and GORs in the scope, where browser-made requests come from. */
export function liveDashboardScope(scope: AdminScope, now: Date): LiveDashboardScope {
  const scoped = MOCK_BUILDINGS.filter((building) => matchesAdminScope(building, scope));
  const roomBuildings = scoped.filter(isRoomBuilding);
  const gorBuildings = scoped.filter(isGorBuilding);
  const types: ReservationType[] = [
    ...(roomBuildings.length > 0 ? (["ruangan"] as const) : []),
    ...(gorBuildings.length > 0 ? (["gor"] as const) : []),
  ];
  return {
    now: now.toISOString(),
    types: types.length > 0 ? types : ["ruangan"],
    rooms: {
      roomCodes: roomBuildings.flatMap((building) => building.floors.flatMap((floor) => floor.rooms.map((room) => room.code))),
      buildingNames: roomBuildings.map((building) => building.name),
    },
    gorNames: gorBuildings.map((building) => building.name),
  };
}

export interface AdminDashboardData {
  scopeLabel: string;
  managedTypes: ReservationType[];
  summaries: TypeSummary[];
  crossFacultyPendingCount: number;
  pendingRequests: ReservationRequest[];
  todayReservations: ReservationRequest[];
  checkedInToday: number;
  activeRooms: number;
  weeklyTrend: { labels: string[]; byType: Record<ReservationType, WeeklyCounts> };
  userActivity: { activeUsers: number; totalUsers: number };
  latestReports: UserReport[];
  live?: LiveDashboardScope;
}

export async function getAdminDashboard(scope: AdminScope): Promise<AdminDashboardData> {
  await connection();
  // TODO: replace with the orval client for the admin dashboard endpoint (no-store, filtered by scope).
  const now = new Date();
  const todayKey = toWibDateKey(now);
  const scopedBuildings = MOCK_BUILDINGS.filter((building) => matchesAdminScope(building, scope));
  const roomBuildings = scopedBuildings.filter(isRoomBuilding);
  const gorBuildings = scopedBuildings.filter(isGorBuilding);
  const managedTypes: ReservationType[] = [
    ...(roomBuildings.length > 0 ? (["ruangan"] as const) : []),
    ...(gorBuildings.length > 0 ? (["gor"] as const) : []),
  ];
  if (managedTypes.length === 0) managedTypes.push("ruangan");

  const rooms = mockRoomsInScope(scope);
  const activeRooms = rooms.filter((room) => room.isActive).length;
  const activeGor = gorBuildings.filter((building) => building.isActive !== false).length;
  const roomCodes = new Set(rooms.map((room) => room.code));
  const gorNames = new Set(gorBuildings.map((building) => building.name));
  const scopeLabel = scopedBuildings.map((building) => building.name).join(", ") || "Belum ada gedung";

  const unitCounts: Record<ReservationType, { active: number; total: number }> = {
    ruangan: { active: activeRooms, total: rooms.length },
    gor: { active: activeGor, total: gorBuildings.length },
    kendaraan: { active: 0, total: 0 },
  };

  if ((await getDataMode()) === "empty") {
    return {
      scopeLabel,
      managedTypes,
      summaries: managedTypes.map((type) => ({
        type,
        today: 0,
        pending: 0,
        activeUnits: unitCounts[type].active,
        totalUnits: unitCounts[type].total,
      })),
      crossFacultyPendingCount: 0,
      pendingRequests: [],
      todayReservations: [],
      checkedInToday: 0,
      activeRooms,
      weeklyTrend: {
        labels: MOCK_WEEKLY_TREND.labels,
        byType: { ruangan: NO_TREND, gor: NO_TREND, kendaraan: NO_TREND },
      },
      userActivity: { activeUsers: 0, totalUsers: BORROWER_ACCOUNTS },
      latestReports: [],
      live: liveDashboardScope(scope, now),
    };
  }

  const roomRequests = roomBuildings.length > 0 ? buildReservationsMock(now).filter((req) => roomCodes.has(req.roomName)) : [];
  const gorRequests =
    gorBuildings.length > 0
      ? buildFacilityRequestsMock(now).filter(
          (req) => req.type === "gor" && (gorNames.has(req.roomName) || gorNames.has(req.buildingName)),
        )
      : [];
  const allRequests = [...roomRequests, ...gorRequests];

  const isToday = (req: ReservationRequest) =>
    toWibDateKey(req.startsAt) === todayKey && (req.status === "disetujui" || req.status === "selesai");

  const pendingRequests = allRequests
    .filter((req) => req.status === "menunggu_persetujuan")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const todayReservations = allRequests
    .filter(isToday)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  return {
    scopeLabel,
    managedTypes,
    summaries: managedTypes.map((type) => ({
      type,
      today: todayReservations.filter((req) => req.type === type).length,
      pending: pendingRequests.filter((req) => req.type === type).length,
      activeUnits: unitCounts[type].active,
      totalUnits: unitCounts[type].total,
    })),
    crossFacultyPendingCount: pendingRequests.filter((req) => req.isCrossFaculty).length,
    pendingRequests,
    todayReservations,
    checkedInToday: todayReservations.filter((req) => req.status === "selesai").length,
    activeRooms,
    weeklyTrend: {
      labels: MOCK_WEEKLY_TREND_BY_TYPE.labels,
      byType: {
        ruangan: roomBuildings.length > 0 ? MOCK_WEEKLY_TREND : NO_TREND,
        gor: gorBuildings.length > 0 ? MOCK_WEEKLY_TREND_BY_TYPE.gor : NO_TREND,
        kendaraan: NO_TREND,
      },
    },
    userActivity: MOCK_USER_ACTIVITY,
    latestReports: buildReportsMock(now)
      .filter((report) => report.roomCode === null || roomCodes.has(report.roomCode))
      .slice(0, 4),
  };
}
