"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveState } from "@/hooks/useLiveData";
import { toWibDateKey } from "@/lib/date";
import { useLiveReports } from "@/shared/reports/liveReports";
import {
  applyRoomEdits,
  ROOM_ADDITIONS_NAME,
  ROOM_EDITS_NAME,
  roomAdditionsSchema,
  roomEditsSchema,
} from "@/shared/rooms/roomEdits";
import { roomRequestsInScope, todaysReservations } from "@/shared/reservation-store/liveDashboard";
import { mergeAdminRequests } from "@/shared/reservation-store/reservationStore";
import { useMockReservations } from "@/shared/reservation-store/useMockReservations";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import type { Room } from "@/types/room";
import { AdminDashboard, type AdminDashboardProps } from "./AdminDashboard";
import { freeUnitsNow } from "./freeUnits";

const LATEST_REPORTS = 4;
const NO_EDITS: Record<string, Room> = {};
const NO_ADDITIONS: Room[] = [];
const MINUTE = 60_000;

/** Starts at the server's time, so the first render matches, then follows the clock minute by minute. */
function useNow(serverNow: string): Date {
  const [now, setNow] = useState(() => new Date(serverNow));
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * The admin gedung / admin GOR dashboard. In the "empty" data mode (`data.live` is set) figures
 * come from browser-stored reservations and reports; otherwise the server's data is shown as is.
 */
export function LiveAdminDashboard({ data, links }: AdminDashboardProps) {
  const store = useMockReservations();
  const reports = useLiveReports(data.latestReports);
  const { live } = data;
  const now = useNow(data.now);
  // Rooms as Kelola Ruangan left them in this browser: switched off, or added, rooms count too.
  const [roomEdits] = useLiveState(ROOM_EDITS_NAME, roomEditsSchema, NO_EDITS);
  const [roomAdditions] = useLiveState(ROOM_ADDITIONS_NAME, roomAdditionsSchema, NO_ADDITIONS);

  const counted = useMemo(() => {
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
      todayReservations,
      checkedInToday: todayReservations.filter((reservation) => reservation.status === "selesai").length,
      latestReports: reports.slice(0, LATEST_REPORTS),
    };
  }, [data, live, store, reports]);

  const shown = useMemo(() => {
    const inScope = new Set(data.buildingIds);
    const rooms = applyRoomEdits([...data.rooms, ...roomAdditions], roomEdits).filter((room) => inScope.has(room.buildingId));
    const units = {
      ruangan: rooms.map((room) => ({ name: room.code, isActive: room.isActive })),
      gor: data.gorUnits,
      kendaraan: [],
    };
    return {
      ...counted,
      summaries: counted.summaries.map((summary) => ({
        ...summary,
        activeUnits: units[summary.type].filter((unit) => unit.isActive).length,
        totalUnits: units[summary.type].length,
        freeNow: freeUnitsNow(units[summary.type], counted.todayReservations, now),
      })),
    };
  }, [counted, data.buildingIds, data.rooms, data.gorUnits, roomEdits, roomAdditions, now]);

  return <AdminDashboard data={shown} links={links} />;
}
