import type { Metadata } from "next";
import { SegmentedNav } from "@/components/ui/SegmentedNav";
import { requireRole } from "@/lib/auth/requireRole";
import { resolveAdminGedungFacilityView } from "@/modules/admin-gedung/reservationScope";
import { ADMIN_GEDUNG_ROUTES } from "@/modules/admin-gedung/routes";
import { getReservationCandidates } from "@/shared/reservation-management/getReservationRequests";
import { ReservationManagement } from "@/shared/reservation-management/ReservationManagement";

export const metadata: Metadata = { title: "Persetujuan Reservasi" };

export default async function Page({ searchParams }: PageProps<"/gedung/reservasi/persetujuan">) {
  const user = await requireRole(["admin_gedung"]);
  const raw = await searchParams;
  const { scope, tipe, hasSwitcher } = await resolveAdminGedungFacilityView(user, raw.tipe);
  const candidates = await getReservationCandidates(scope, tipe);
  const suffix = hasSwitcher ? `?tipe=${tipe}` : "";

  return (
    <ReservationManagement
      tipe={tipe}
      tab="persetujuan"
      links={{
        persetujuan: `${ADMIN_GEDUNG_ROUTES.reservationApprovals}${suffix}`,
        riwayat: `${ADMIN_GEDUNG_ROUTES.reservationHistory}${suffix}`,
      }}
      leading={
        hasSwitcher ? (
          <SegmentedNav
            label="Pilih fasilitas"
            items={[
              { href: `${ADMIN_GEDUNG_ROUTES.reservationApprovals}?tipe=ruangan`, label: "Ruangan", active: tipe === "ruangan" },
              { href: `${ADMIN_GEDUNG_ROUTES.reservationApprovals}?tipe=gor`, label: "GOR", active: tipe === "gor" },
            ]}
          />
        ) : undefined
      }
      {...candidates}
    />
  );
}
