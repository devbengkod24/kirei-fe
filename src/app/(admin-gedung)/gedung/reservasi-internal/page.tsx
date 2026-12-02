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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-primary-soft px-3 py-2 text-xs text-primary">
        <p>
          Pemesanan dari halaman Reservasi Internal langsung berstatus Disetujui tanpa alur persetujuan di Kelola Reservasi.
        </p>
        {hasSwitcher && (
          <SegmentedNav
            label="Pilih jenis reservasi internal"
            items={[
              { href: `${ADMIN_GEDUNG_ROUTES.internalReservation}?tipe=ruangan`, label: "Ruangan", active: tipe === "ruangan" },
              { href: `${ADMIN_GEDUNG_ROUTES.internalReservation}?tipe=gor`, label: "GOR", active: tipe === "gor" },
            ]}
          />
        )}
      </div>

      <ReservationFormPage
        tipe={tipe}
        scope={scope}
        requester={{ name: user.name, fakultasId: user.fakultasId }}
        owner={{ id: user.id, name: user.name, email: user.email, detail: "Admin Gedung" }}
        mode="internal"
        purposePlaceholder={tipe === "gor" ? "Contoh: Kegiatan olahraga resmi fakultas" : "Contoh: Rapat dosen prodi"}
        fitClassName="lg:h-[calc(100dvh-11rem)]"
        links={{
          history: `${ADMIN_GEDUNG_ROUTES.reservationHistory}${suffix}`,
          historyLabel: "Buka Kelola Reservasi",
        }}
      />
    </div>
  );
}
