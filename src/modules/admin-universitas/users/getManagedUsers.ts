import { connection } from "next/server";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_OPERATOR_FLOOR } from "@/mocks/operator";
import { MOCK_ACCOUNTS } from "@/mocks/user";
import { MOCK_MANAGED_USERS } from "@/mocks/users";
import type { ManagedRole, ManagedUser } from "@/types/managedUser";
import { placeAccountName } from "./userTabs";

const MANAGED_ROLES: readonly string[] = ["organisasi", "dosen", "admin_gedung", "operator"] satisfies ManagedRole[];
const isManagedRole = (role: string): role is ManagedRole => MANAGED_ROLES.includes(role);

/** The demo login accounts as Kelola Pengguna lists them: all that exists in the "empty" data mode. */
export function demoAccountUsers(): ManagedUser[] {
  return MOCK_ACCOUNTS.flatMap((account): ManagedUser[] => {
    if (!isManagedRole(account.role)) return [];
    const { buildingId, floorNumber } = MOCK_OPERATOR_FLOOR;
    const floorId = `${buildingId}-${floorNumber}`;
    const assignedIds = account.buildingIds ?? [buildingId];
    const assignedBuildings = MOCK_BUILDINGS.filter((item) => assignedIds.includes(item.id));
    const operatorBuilding = MOCK_BUILDINGS.find((item) => item.id === buildingId);

    const name =
      account.role === "admin_gedung"
        ? placeAccountName("admin_gedung", assignedBuildings)
        : account.role === "operator" && operatorBuilding
          ? placeAccountName("operator", operatorBuilding, floorId)
          : account.name;

    return [
      {
        id: account.id,
        role: account.role,
        name,
        email: account.email,
        fakultasId: account.role === "dosen" ? account.fakultasId : null,
        npp: account.role === "dosen" ? "19800521" : undefined,
        buildingIds: account.role === "admin_gedung" ? assignedIds : undefined,
        floor: account.role === "operator" ? { buildingId, floorId } : undefined,
        isActive: true,
      },
    ];
  });
}

export async function getManagedUsers(role: ManagedRole): Promise<ManagedUser[]> {
  await connection();
  // TODO: replace with the orval client for users (no-store, filtered by role).
  const users = (await getDataMode()) === "sample" ? MOCK_MANAGED_USERS : demoAccountUsers();
  return users.filter((user) => user.role === role);
}
