import type { Building } from "@/types/facility";
import type { ManagedRole } from "@/types/managedUser";

/** Query parameter of the account tab, e.g. `?tab=operator`. */
export const USER_TAB_PARAM = "tab";

export interface UserTabConfig {
  label: string;
  detailTitle: string;
  /**
   * Which fields the accounts of this tab have. Admin gedung and operator accounts belong to
   * buildings/floors, not a named individual profile; `building` supports multi-building/GOR access,
   * while `floor` assigns an operator to one floor.
   */
  fields: { name: boolean; npp: boolean; fakultas: boolean; building: boolean; floor: boolean };
  namePlaceholder: string;
  emailPlaceholder: string;
  /** Shown when the faculty is missing; only for tabs with a faculty. */
  fakultasMessage?: string;
}

export const USER_TABS: Record<ManagedRole, UserTabConfig> = {
  organisasi: {
    label: "Ormawa",
    detailTitle: "Detail Ormawa",
    fields: { name: true, npp: false, fakultas: false, building: false, floor: false },
    namePlaceholder: "Contoh: UKM Paduan Suara",
    emailPlaceholder: "nama@dinus.ac.id",
  },
  dosen: {
    label: "Dosen",
    detailTitle: "Detail Dosen",
    fields: { name: true, npp: true, fakultas: true, building: false, floor: false },
    namePlaceholder: "Contoh: Dr. Andi Pratama, M.Kom.",
    emailPlaceholder: "nama@dsn.dinus.ac.id",
    fakultasMessage: "Pilih fakultas dosen.",
  },
  admin_gedung: {
    label: "Admin Gedung",
    detailTitle: "Detail Admin Gedung",
    fields: { name: false, npp: false, fakultas: false, building: true, floor: false },
    namePlaceholder: "",
    emailPlaceholder: "nama@dinus.ac.id",
  },
  operator: {
    label: "Operator",
    detailTitle: "Detail Operator",
    fields: { name: false, npp: false, fakultas: false, building: false, floor: true },
    namePlaceholder: "",
    emailPlaceholder: "nama@dinus.ac.id",
  },
};

export const USER_ROLES = Object.keys(USER_TABS) as ManagedRole[];

/** Drivers have no account, but are managed on the same page, in their own tab. */
export const STAFF_TAB = "staf";

export type UserPageTab = ManagedRole | typeof STAFF_TAB;

/** Tabs of Kelola Pengguna, in order: one per account role, then the drivers. */
export const USER_PAGE_TABS: { id: UserPageTab; label: string }[] = [
  ...USER_ROLES.map((role) => ({ id: role, label: USER_TABS[role].label })),
  { id: STAFF_TAB, label: "Staf" },
];

/** The tab in the URL; maps legacy `admin_fakultas` to `admin_gedung` and falls back to Ormawa. */
export function parseUserTab(value: string | string[] | undefined): UserPageTab {
  const raw = Array.isArray(value) ? value[0] : value;
  const tab = raw === "admin_fakultas" ? "admin_gedung" : raw;
  return USER_PAGE_TABS.some((item) => item.id === tab) ? (tab as UserPageTab) : "organisasi";
}

/**
 * Display name of an account without a personal name field:
 * - operator: "Operator Gedung H Lantai 5"
 * - admin_gedung: "Admin Gedung H", "Admin GOR Udinus", or "Admin Gedung H & Gedung D"
 */
export function placeAccountName(role: ManagedRole, target: Building | Building[], floorId?: string): string {
  const buildings = Array.isArray(target) ? target : [target];
  if (role === "operator") {
    const building = buildings[0];
    if (!building) return "Operator Gedung";
    const floor = building.floors.find((item) => item.id === floorId);
    return `Operator ${building.name}${floor ? ` Lantai ${floor.number}` : ""}`;
  }
  if (buildings.length === 0) return "Admin Gedung";
  if (buildings.length === 1) return `Admin ${buildings[0].name}`;
  if (buildings.length === 2) return `Admin ${buildings[0].name} & ${buildings[1].name}`;
  return `Admin ${buildings[0].name} (+${buildings.length - 1} gedung lainnya)`;
}
