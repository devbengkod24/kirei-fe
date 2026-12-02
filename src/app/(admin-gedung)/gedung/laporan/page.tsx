import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/requireRole";
import { adminScopeForUser } from "@/shared/admin-scope";
import { ContactPage } from "@/shared/contact/ContactPage";
import { getUserReports } from "@/shared/reports/getUserReports";
import { UserReportList } from "@/shared/reports/UserReportList";

export const metadata: Metadata = { title: "Laporan Pengguna" };

export default async function Page() {
  const user = await requireRole(["admin_gedung"]);
  const reports = await getUserReports(adminScopeForUser(user));

  return (
    <div className="flex flex-col gap-6">
      <UserReportList reports={reports} loadedAt={new Date().toISOString()} />
      <ContactPage authorName={user.name} reporterType="staf" />
    </div>
  );
}
