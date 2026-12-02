import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { adminScopeForUser } from "@/shared/admin-scope";
import { getRooms } from "@/shared/rooms/getRooms";
import { RoomManager } from "@/shared/rooms/RoomManager";

export const metadata: Metadata = { title: "Kelola Ruangan" };

export default async function Page() {
  const user = await requireRole(["admin_gedung"]);
  const { buildings, rooms } = await getRooms(adminScopeForUser(user));

  return <RoomManager buildings={buildings} rooms={rooms} canChangeManager={false} canAddRoom />;
}
