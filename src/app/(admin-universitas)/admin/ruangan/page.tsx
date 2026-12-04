import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { ALL_ADMIN_SCOPE } from "@/shared/admin-scope";
import { getRooms } from "@/shared/rooms/getRooms";
import { RoomManager } from "@/shared/rooms/RoomManager";

export const metadata: Metadata = { title: "Kelola Ruangan" };

export default async function Page() {
  await requireRole(["admin_universitas"]);
  // All classroom buildings: admin universitas can also add rooms per floor (including new buildings).
  const { buildings, rooms } = await getRooms(ALL_ADMIN_SCOPE);

  return <RoomManager buildings={buildings} rooms={rooms} canChangeManager canAddRoom />;
}
