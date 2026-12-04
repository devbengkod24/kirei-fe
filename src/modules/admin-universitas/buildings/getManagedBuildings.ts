import { connection } from "next/server";
import { ALL_ADMIN_SCOPE } from "@/shared/admin-scope";
import { getBuildings } from "@/shared/facilities/getBuildings";
import { getFakultasOptions } from "@/shared/fakultas-filter/getFakultasOptions";
import type { Building } from "@/types/facility";
import type { Fakultas } from "@/types/fakultas";
import type { ManagedUser } from "@/types/managedUser";
import { getManagedUsers } from "../users/getManagedUsers";

export interface ManagedBuildingsData {
  buildings: Building[];
  admins: ManagedUser[];
  fakultasOptions: Fakultas[];
}

export async function getManagedBuildings(): Promise<ManagedBuildingsData> {
  await connection();
  // TODO: replace with the orval clients for buildings, admin_gedung accounts, and faculties (no-store).
  const [buildings, admins, fakultasOptions] = await Promise.all([
    getBuildings(ALL_ADMIN_SCOPE),
    getManagedUsers("admin_gedung"),
    getFakultasOptions(),
  ]);
  return { buildings, admins, fakultasOptions };
}
