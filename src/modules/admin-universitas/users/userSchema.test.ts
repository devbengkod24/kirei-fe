import { describe, expect, it } from "vitest";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_MANAGED_USERS } from "@/mocks/users";
import { createUserSchema, managedUsersSchema, passwordResetSchema, searchUsers, toManagedUser } from "./userSchema";
import { parseUserTab } from "./userTabs";

const issues = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  result.success ? {} : Object.fromEntries(result.error!.issues.map((issue) => [issue.path.join("."), issue.message]));

const PASSWORD = { password: "rahasia123", confirmation: "rahasia123" };
const NO_FLOOR = { buildingIds: [], buildingId: "", floorId: "" };

describe("new ormawa", () => {
  const schema = createUserSchema("organisasi", MOCK_MANAGED_USERS);

  it("stores an ormawa without a faculty, even if one slipped into the form", () => {
    const values = schema.parse({ name: "UKM Paduan Suara", email: " PADUANSUARA@dinus.ac.id ", fakultas: "fik", npp: "", ...NO_FLOOR, ...PASSWORD });
    expect(values.email).toBe("paduansuara@dinus.ac.id");
    const user = toManagedUser(values, "organisasi", "new-1");
    expect(user).toMatchObject({ fakultasId: null, npp: undefined, isActive: true });
    expect(user).not.toHaveProperty("password");
  });

  it("rejects an email another account already uses, whatever the case", () => {
    expect(issues(schema.safeParse({ name: "HMTI Baru", email: "HMTI@dinus.ac.id", fakultas: "", npp: "", ...NO_FLOOR, ...PASSWORD }))).toEqual({
      email: "Email ini sudah dipakai akun lain.",
    });
  });
});

describe("new dosen", () => {
  const schema = createUserSchema("dosen", []);

  it("needs a faculty and a numeric NPP", () => {
    expect(issues(schema.safeParse({ name: "Dr. Andi", email: "andi@dsn.dinus.ac.id", fakultas: "", npp: "12a", ...NO_FLOOR, ...PASSWORD }))).toEqual({
      fakultas: "Pilih fakultas dosen.",
      npp: "NPP berisi 8 sampai 18 angka.",
    });
    expect(schema.safeParse({ name: "Dr. Andi", email: "andi@dsn.dinus.ac.id", fakultas: "fik", npp: "19900101", ...NO_FLOOR, ...PASSWORD }).success).toBe(true);
  });
});

describe("new admin gedung", () => {
  const schema = createUserSchema("admin_gedung", MOCK_MANAGED_USERS, MOCK_BUILDINGS);
  const base = { name: "", email: "lina@dinus.ac.id", fakultas: "", npp: "", buildingId: "", floorId: "", ...PASSWORD };

  it("requires at least one assignable building or GOR, supporting multi-building assignment", () => {
    expect(issues(schema.safeParse({ ...base, buildingIds: [] }))).toEqual({
      buildingIds: "Pilih minimal satu gedung atau GOR yang dikelola.",
    });
    // BIUM-locked Gedung E is excluded from assignable buildings.
    expect(issues(schema.safeParse({ ...base, buildingIds: ["gedung-e"] }))).toEqual({
      buildingIds: "Pilih minimal satu gedung atau GOR yang dikelola.",
    });

    const single = schema.parse({ ...base, buildingIds: ["gor-udinus"] });
    expect(toManagedUser(single, "admin_gedung", "new-gor", MOCK_BUILDINGS)).toMatchObject({
      name: "Admin GOR Udinus",
      fakultasId: null,
      buildingIds: ["gor-udinus"],
      npp: undefined,
      floor: undefined,
    });

    const multi = schema.parse({ ...base, buildingIds: ["gedung-h", "gedung-d"] });
    expect(toManagedUser(multi, "admin_gedung", "new-multi", MOCK_BUILDINGS)).toMatchObject({
      name: "Admin Gedung H & Gedung D",
      buildingIds: ["gedung-h", "gedung-d"],
    });
  });

  it("allows assigning an existing building across multiple admin accounts", () => {
    expect(
      MOCK_MANAGED_USERS.filter((user) => user.role === "admin_gedung" && user.buildingIds?.includes("gedung-h")),
    ).toHaveLength(2);
    expect(schema.safeParse({ ...base, buildingIds: ["gedung-h"] }).success).toBe(true);
  });
});

describe("new operator", () => {
  const schema = createUserSchema("operator", [], MOCK_BUILDINGS);
  const base = { name: "", email: "agus.baru@dinus.ac.id", fakultas: "", npp: "", buildingIds: [], ...PASSWORD };

  it("needs a floor that belongs to the chosen classroom building and rejects GOR", () => {
    expect(issues(schema.safeParse({ ...base, buildingId: "", floorId: "" }))).toEqual({
      buildingId: "Pilih gedung tempat operator bertugas.",
    });
    expect(issues(schema.safeParse({ ...base, buildingId: "gor-udinus", floorId: "" }))).toEqual({
      buildingId: "Pilih gedung tempat operator bertugas.",
    });
    expect(issues(schema.safeParse({ ...base, buildingId: "gedung-h", floorId: "gedung-e-2" }))).toEqual({
      floorId: "Pilih lantai tempat operator bertugas.",
    });
    const values = schema.parse({ ...base, buildingId: "gedung-h", floorId: "gedung-h-7" });
    expect(toManagedUser(values, "operator", "new", MOCK_BUILDINGS)).toMatchObject({
      name: "Operator Gedung H Lantai 7",
      fakultasId: null,
      floor: { buildingId: "gedung-h", floorId: "gedung-h-7" },
    });
  });
});

describe("names", () => {
  it("are required for ormawa and dosen only", () => {
    const base = { email: "baru@dinus.ac.id", fakultas: "", npp: "", ...NO_FLOOR, ...PASSWORD };
    expect(issues(createUserSchema("organisasi", []).safeParse({ ...base, name: " a " }))).toEqual({
      name: "Tulis nama minimal 3 karakter.",
    });
    expect(
      createUserSchema("admin_gedung", [], MOCK_BUILDINGS).safeParse({
        ...base,
        name: "",
        buildingIds: ["gedung-d"],
      }).success,
    ).toBe(true);
  });
});

describe("passwords", () => {
  it("need at least 8 characters and a matching confirmation, on create and on reset", () => {
    const create = createUserSchema("organisasi", []);
    const base = { name: "UKM Catur", email: "catur@dinus.ac.id", fakultas: "", npp: "", ...NO_FLOOR };
    expect(issues(create.safeParse({ ...base, password: "pendek", confirmation: "pendek" }))).toEqual({
      password: "Kata sandi minimal 8 karakter.",
    });
    expect(issues(passwordResetSchema.safeParse({ password: "rahasia123", confirmation: "rahasia124" }))).toEqual({
      confirmation: "Konfirmasi tidak sama dengan kata sandi.",
    });
    expect(passwordResetSchema.safeParse(PASSWORD).success).toBe(true);
  });

  it("keep the old password when both reset fields are empty", () => {
    expect(passwordResetSchema.safeParse({ password: "", confirmation: "" }).success).toBe(true);
    expect(issues(passwordResetSchema.safeParse({ password: "", confirmation: "rahasia123" }))).toEqual({
      password: "Kata sandi minimal 8 karakter.",
      confirmation: "Konfirmasi tidak sama dengan kata sandi.",
    });
  });
});

describe("managedUsersSchema legacy migration", () => {
  it("normalizes legacy admin_fakultas + buildingId records to admin_gedung + buildingIds", () => {
    const parsed = managedUsersSchema.parse([
      { id: "old-1", role: "admin_fakultas", name: "Admin H", email: "h@dinus.ac.id", fakultasId: null, buildingId: "gedung-h", isActive: true },
    ]);
    expect(parsed[0]).toMatchObject({ role: "admin_gedung", buildingIds: ["gedung-h"] });
  });
});

describe("searchUsers", () => {
  it("matches name, email, NPP, or assigned building name regardless of case", () => {
    const buildingNames = new Map([["gor-udinus", "GOR Udinus"]]);
    expect(searchUsers(MOCK_MANAGED_USERS, "hmti").map((user) => user.name)).toEqual(["HMTI"]);
    expect(searchUsers(MOCK_MANAGED_USERS, "19820411").map((user) => user.name)).toEqual(["Dr. Hendra Gunawan, S.Kom"]);
    expect(searchUsers(MOCK_MANAGED_USERS, "gor", buildingNames).some((user) => user.email === "admin.gor@dinus.ac.id")).toBe(true);
    expect(searchUsers(MOCK_MANAGED_USERS, "  ")).toHaveLength(MOCK_MANAGED_USERS.length);
  });
});

describe("parseUserTab", () => {
  it("reads current and legacy tab params and falls back to Ormawa for unknown", () => {
    expect(parseUserTab("dosen")).toBe("dosen");
    expect(parseUserTab(["dosen", "organisasi"])).toBe("dosen");
    expect(parseUserTab("admin_gedung")).toBe("admin_gedung");
    expect(parseUserTab("admin_fakultas")).toBe("admin_gedung");
    expect(parseUserTab("operator")).toBe("operator");
    expect(parseUserTab("staf")).toBe("staf");
    expect(parseUserTab("admin_universitas")).toBe("organisasi");
    expect(parseUserTab(undefined)).toBe("organisasi");
  });
});
