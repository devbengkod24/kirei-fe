import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { ADMIN_GEDUNG_ROUTES } from "@/modules/admin-gedung/routes";
import { LiveAdminDashboard } from "@/shared/admin-dashboard/LiveAdminDashboard";
import { getAdminDashboard } from "@/shared/admin-dashboard/getAdminDashboard";
import { adminScopeForUser } from "@/shared/admin-scope";

export const metadata: Metadata = { title: "Dashboard Admin Gedung" };

export default async function Page() {
  const user = await requireRole(["admin_gedung"]);
  const data = await getAdminDashboard(adminScopeForUser(user));

  return (
    <LiveAdminDashboard
      data={data}
      links={{
        pending: ADMIN_GEDUNG_ROUTES.reservationApprovals,
        reservations: ADMIN_GEDUNG_ROUTES.reservationHistory,
        internalReservation: ADMIN_GEDUNG_ROUTES.internalReservation,
        reports: ADMIN_GEDUNG_ROUTES.reports,
      }}
    />
  );
}
