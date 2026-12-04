import { z } from "zod";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import { MIN_PASSWORD_LENGTH } from "@/shared/profile/changePassword";
import type { Building } from "@/types/facility";
import type { ManagedRole, ManagedUser } from "@/types/managedUser";
import { placeAccountName, USER_TABS } from "./userTabs";

// Same length rule as Ubah Kata Sandi in Profil. Laravel checks it again.
const PASSWORD_TOO_SHORT = `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;

const passwordShape = {
  password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
  confirmation: z.string(),
};

type IssueSink = { addIssue: (issue: { code: "custom"; path: string[]; message: string }) => void };

function requireMatchingPassword(values: { password: string; confirmation: string }, ctx: IssueSink) {
  if (values.confirmation !== values.password) {
    ctx.addIssue({ code: "custom", path: ["confirmation"], message: "Konfirmasi tidak sama dengan kata sandi." });
  }
}

/** A new password an admin may set for an existing account; both fields empty means keep the old one. */
export const passwordResetSchema = z
  .object({ password: z.string(), confirmation: z.string() })
  .superRefine((values, ctx) => {
    if (!values.password && !values.confirmation) return;
    if (values.password.length < MIN_PASSWORD_LENGTH) {
      ctx.addIssue({ code: "custom", path: ["password"], message: PASSWORD_TOO_SHORT });
    }
    requireMatchingPassword(values, ctx);
  });

export type PasswordResetValues = z.infer<typeof passwordResetSchema>;

/**
 * New account for one tab. Which of name, NPP, faculty, buildingIds, and floor are asked follows
 * USER_TABS. Email must not be taken by another account in the list.
 */
export function createUserSchema(role: ManagedRole, existing: ManagedUser[], buildings: Building[] = []) {
  const taken = new Set(existing.map((user) => user.email.toLowerCase()));
  const assignableIds = new Set(buildings.filter((building) => !building.lockedToUniversity).map((building) => building.id));
  const { fields, fakultasMessage } = USER_TABS[role];
  return z
    .object({
      name: z.string().trim(),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Format email tidak valid."))
        .refine((email) => !taken.has(email), "Email ini sudah dipakai akun lain."),
      fakultas: z.string(),
      npp: z.string().trim(),
      buildingIds: z.array(z.string()),
      buildingId: z.string(),
      floorId: z.string(),
      ...passwordShape,
    })
    .superRefine((values, ctx) => {
      requireMatchingPassword(values, ctx);
      if (fields.name && values.name.length < 3) {
        ctx.addIssue({ code: "custom", path: ["name"], message: "Tulis nama minimal 3 karakter." });
      } else if (fields.name && values.name.length > 120) {
        ctx.addIssue({ code: "custom", path: ["name"], message: "Nama maksimal 120 karakter." });
      }
      if (fields.building) {
        const chosen = values.buildingIds.filter((id) => assignableIds.has(id));
        if (chosen.length === 0) {
          ctx.addIssue({
            code: "custom",
            path: ["buildingIds"],
            message: "Pilih minimal satu gedung atau GOR yang dikelola.",
          });
        }
      }
      if (fields.fakultas && !values.fakultas) {
        ctx.addIssue({ code: "custom", path: ["fakultas"], message: fakultasMessage ?? "Pilih fakultas." });
      }
      if (fields.npp && !/^\d{8,18}$/.test(values.npp)) {
        ctx.addIssue({ code: "custom", path: ["npp"], message: "NPP berisi 8 sampai 18 angka." });
      }
      if (fields.floor) {
        const building = buildings.find((item) => item.id === values.buildingId && isRoomBuilding(item));
        if (!building) {
          ctx.addIssue({ code: "custom", path: ["buildingId"], message: "Pilih gedung tempat operator bertugas." });
        } else if (!building.floors.some((floor) => floor.id === values.floorId)) {
          ctx.addIssue({ code: "custom", path: ["floorId"], message: "Pilih lantai tempat operator bertugas." });
        }
      }
    });
}

function normalizeLegacyUserRecord(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) return raw;
  const record = { ...(raw as Record<string, unknown>) };
  if (record.role === "admin_fakultas") record.role = "admin_gedung";
  if (record.buildingIds === undefined && typeof record.buildingId === "string" && record.buildingId) {
    record.buildingIds = [record.buildingId];
  }
  return record;
}

/** Accounts as the "empty" data mode keeps them in the browser. Passwords are never part of it. */
export const managedUsersSchema: z.ZodType<ManagedUser[]> = z.array(
  z.preprocess(
    normalizeLegacyUserRecord,
    z.object({
      id: z.string(),
      role: z.enum(["organisasi", "dosen", "admin_gedung", "operator"]),
      name: z.string(),
      email: z.string(),
      fakultasId: z.string().nullable(),
      npp: z.string().optional(),
      buildingIds: z.array(z.string()).optional(),
      floor: z.object({ buildingId: z.string(), floorId: z.string() }).optional(),
      isActive: z.boolean(),
    }),
  ),
);

export type NewUserInput = z.input<ReturnType<typeof createUserSchema>>;
export type NewUserValues = z.output<ReturnType<typeof createUserSchema>>;

/**
 * The account as listed. The password goes only to the API, never into the list. Accounts without
 * a name field are named after their building(s) / floor, which the schema has already checked.
 */
export function toManagedUser(values: NewUserValues, role: ManagedRole, id: string, buildings: Building[] = []): ManagedUser {
  const { fields } = USER_TABS[role];
  const assignedIds = fields.building
    ? Array.from(new Set(values.buildingIds)).filter((itemId) => buildings.some((item) => item.id === itemId && !item.lockedToUniversity))
    : [];
  const assignedBuildings = buildings.filter((item) => assignedIds.includes(item.id));
  const operatorBuilding = buildings.find((item) => item.id === values.buildingId);
  const name = fields.name
    ? values.name
    : fields.building
      ? placeAccountName(role, assignedBuildings)
      : operatorBuilding
        ? placeAccountName(role, operatorBuilding, values.floorId)
        : values.name;

  return {
    id,
    role,
    name,
    email: values.email,
    fakultasId: fields.fakultas ? values.fakultas : null,
    npp: fields.npp ? values.npp : undefined,
    buildingIds: fields.building ? assignedIds : undefined,
    floor: fields.floor ? { buildingId: values.buildingId, floorId: values.floorId } : undefined,
    isActive: true,
  };
}

/** Case-insensitive match on name, email, NPP, or assigned building names. */
export function searchUsers(
  users: ManagedUser[],
  query: string,
  buildingNameById: ReadonlyMap<string, string> = new Map(),
): ManagedUser[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return users;
  return users.filter((user) => {
    const assignedNames = (user.buildingIds ?? []).map((id) => buildingNameById.get(id) ?? id).join(" ");
    return [user.name, user.email, user.npp ?? "", assignedNames].some((field) => field.toLowerCase().includes(needle));
  });
}
