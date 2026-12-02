"use client";

import { useMemo } from "react";
import { toWibDateKey } from "@/lib/date";
import { useLiveReports } from "@/shared/reports/liveReports";
import { activeBorrowers, roomRequestsInScope, todaysReservations, weeklyCounts } from "@/shared/reservation-store/liveDashboard";
import { mergeAdminRequests } from "@/shared/reservation-store/reservationStore";
import { useMockReservations } from "@/shared/reservation-store/useMockReservations";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import { AdminDashboard, type AdminDashboardProps } from "./AdminDashboard";

const LATEST_REPORTS = 4;

/**
 * The admin gedung / admin GOR dashboard. In the "empty" data mode (`data.live` is set) figures
 * come from browser-stored reservations and reports; otherwise the server's data is shown as is.
 */
export function LiveAdminDashboard({ data, links }: AdminDashboardProps) {
  const store = useMockReservations();
  const reports = useLiveReports(data.latestReports);
  const { live } = data;

  const shown = useMemo(() => {
    if (!live) return data;
    const todayKey = toWibDateKey(live.now);
    const byType: Record<ReservationType, ReservationRequest[]> = {
      ruangan: live.rooms.buildingNames.length > 0 ? roomRequestsInScope(store, live.rooms) : [],
      gor: live.gorNames.length > 0 ? mergeAdminRequests([], store, "gor", live.gorNames, live.gorNames) : [],
      kendaraan: [],
    };
    const all = [...byType.ruangan, ...byType.gor];
    const pendingRequests = all
      .filter((request) => request.status === "menunggu_persetujuan")
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
    const todayReservations = todaysReservations(all, todayKey);
    return {
      ...data,
      summaries: data.summaries.map((summary) => ({
        ...summary,
        today: todaysReservations(byType[summary.type], todayKey).length,
        pending: byType[summary.type].filter((request) => request.status === "menunggu_persetujuan").length,
      })),
      pendingRequests,
      crossFacultyPendingCount: pendingRequests.filter((request) => request.isCrossFaculty).length,
      todayReservations,
      checkedInToday: todayReservations.filter((reservation) => reservation.status === "selesai").length,
      weeklyTrend: {
        labels: data.weeklyTrend.labels,
        byType: {
          ruangan: weeklyCounts(byType.ruangan, todayKey),
          gor: weeklyCounts(byType.gor, todayKey),
          kendaraan: weeklyCounts([], todayKey),
        },
      },
      userActivity: { ...data.userActivity, activeUsers: Math.min(activeBorrowers(all, todayKey), data.userActivity.totalUsers) },
      latestReports: reports.slice(0, LATEST_REPORTS),
    };
  }, [data, live, store, reports]);

  return <AdminDashboard data={shown} links={links} />;
}
