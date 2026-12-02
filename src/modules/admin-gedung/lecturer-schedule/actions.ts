"use server";

import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { setMockLecturerSchedule } from "@/mocks/lecturerSchedules";
import { adminScopeForUser } from "@/shared/admin-scope";
import type { LecturerSchedule, Weekday } from "@/types/schedule";
import { facultyRoomCodes } from "./getLecturerSchedule";
import { lecturerScheduleInputSchema } from "./scheduleCsv";

export type SaveScheduleResult = { ok: true; schedule: LecturerSchedule } | { ok: false; message: string };

/** Replaces the faculty/building lecture schedule. The rows were checked in the browser and are checked again here. */
export async function saveLecturerSchedule(input: unknown): Promise<SaveScheduleResult> {
  const user = await getCurrentUser();
  // UX guard only. TODO: POST to kirei-api, which checks the role, building scope, and every row itself.
  if (user.role !== "admin_gedung") {
    return { ok: false, message: "Hanya admin gedung yang bisa mengunggah jadwal dosen." };
  }

  const parsed = lecturerScheduleInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Data jadwal tidak valid. Unggah ulang berkas CSV." };

  const scope = adminScopeForUser(user);
  const rooms = new Set(facultyRoomCodes(user.fakultasId ?? "", scope));
  const seeded = (await getDataMode()) === "sample";
  if (seeded && parsed.data.entries.some((entry) => !rooms.has(entry.roomCode))) {
    return { ok: false, message: "Ada ruangan yang bukan milik gedung Anda. Unggah ulang berkas CSV." };
  }

  const scheduleKey = user.fakultasId ?? user.buildingIds?.[0] ?? "";
  if (!scheduleKey) {
    return { ok: false, message: "Akun admin gedung belum terhubung ke gedung kuliah." };
  }

  const schedule: LecturerSchedule = {
    fakultasId: scheduleKey,
    semester: parsed.data.semester,
    entries: parsed.data.entries.map((entry) => ({ ...entry, day: entry.day as Weekday })),
    uploadedAt: new Date().toISOString(),
  };
  if (seeded) setMockLecturerSchedule(schedule);
  return { ok: true, schedule };
}
