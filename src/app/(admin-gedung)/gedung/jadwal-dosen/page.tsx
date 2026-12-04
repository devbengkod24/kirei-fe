import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { getLecturerSchedule } from "@/modules/admin-gedung/lecturer-schedule/getLecturerSchedule";
import { ScheduleManager } from "@/modules/admin-gedung/lecturer-schedule/ScheduleManager";
import { adminScopeForUser } from "@/shared/admin-scope";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import { getBuildings } from "@/shared/facilities/getBuildings";

export const metadata: Metadata = { title: "Kelola Jadwal" };

export default async function Page() {
  const user = await requireRole(["admin_gedung"]);
  const scope = adminScopeForUser(user);
  const scopedBuildings = (await getBuildings(scope)).filter(isRoomBuilding);
  const building = scopedBuildings[0] ?? null;
  const scheduleKey = user.fakultasId ?? building?.fakultasId ?? building?.id ?? "";
  const { schedule } = await getLecturerSchedule(scheduleKey, scope);

  return (
    <ScheduleManager
      fakultasId={scheduleKey}
      building={building}
      schedule={schedule}
      now={new Date().toISOString()}
      templateHref="/samples/jadwal-dosen.csv"
    />
  );
}
