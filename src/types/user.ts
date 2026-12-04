export type UserRole = "organisasi" | "dosen" | "admin_gedung" | "admin_universitas" | "operator";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  /** null for admin_universitas and ormawa; dosen carry their faculty. */
  fakultasId: string | null;
  /** Assigned building or GOR ids for admin_gedung; omitted/empty for other roles. */
  buildingIds?: string[];
  avatarUrl?: string;
}
