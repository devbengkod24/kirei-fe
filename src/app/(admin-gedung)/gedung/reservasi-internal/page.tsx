import type { Metadata } from "next";
import { SegmentedNav } from "@/components/ui/SegmentedNav";
import { requireRole } from "@/lib/auth/requireRole";
import { resolveAdminGedungFacilityView } from "@/modules/admin-gedung/reservationScope";
import { ADMIN_GEDUNG_ROUTES } from "@/modules/admin-gedung/routes";
import { ReservationFormPage } from "@/shared/reservation-form/ReservationFormPage";

export const metadata: Metadata = { title: "Reservasi Internal" };

// Clearly separated from Kelola Reservasi: bookings created here are approved right away for internal operations.
export default async function Page({ searchParams }: PageProps<"/gedung/reservasi-internal">) {
  const user = await requireRole(["admin_gedung"]);
  const raw = await searchParams;
  const { scope, tipe, hasSwitcher } = await resolveAdminGedungFacilityView(user, raw.tipe);
  const suffix = hasSwitcher ? `?tipe=${tipe}` : "";

  return (
    <div className="flex flex-col gap-3">
      {hasSwitcher && (
        <div className="flex justify-end">
          <SegmentedNav
            label="Pilih jenis reservasi internal"
            items={[
              { href: `${ADMIN_GEDUNG_ROUTES.internalReservation}?tipe=ruangan`, label: "Ruangan", active: tipe === "ruangan" },
              { href: `${ADMIN_GEDUNG_ROUTES.internalReservation}?tipe=gor`, label: "GOR", active: tipe === "gor" },
            ]}
          />
        </div>
      )}

      <ReservationFormPage
        tipe={tipe}
        scope={scope}
        requester={{ name: user.name, fakultasId: user.fakultasId }}
        owner={{ id: user.id, name: user.name, email: user.email, detail: "Admin Gedung" }}
        mode="internal"
        purposePlaceholder={tipe === "gor" ? "Contoh: Kegiatan olahraga resmi fakultas" : "Contoh: Rapat dosen prodi"}
        fitClassName={hasSwitcher ? "lg:h-[calc(100dvh-10.5rem)]" : "lg:h-[calc(100dvh-7.25rem)]"}
        links={{
          history: `${ADMIN_GEDUNG_ROUTES.reservationHistory}${suffix}`,
          historyLabel: "Buka Kelola Reservasi",
        }}
      />
    </div>
  );
}
