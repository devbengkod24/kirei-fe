import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { BuildingManagement } from "@/modules/admin-universitas/buildings/BuildingManagement";
import { getManagedBuildings } from "@/modules/admin-universitas/buildings/getManagedBuildings";

export const metadata: Metadata = { title: "Kelola Gedung" };

export default async function Page() {
  await requireRole(["admin_universitas"]);
  const data = await getManagedBuildings();

  return <BuildingManagement buildings={data.buildings} admins={data.admins} fakultasOptions={data.fakultasOptions} />;
}
