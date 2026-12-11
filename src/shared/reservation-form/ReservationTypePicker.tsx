import Image from "next/image";
import Link from "next/link";
import { RESERVATION_TYPES, type ReservationType } from "@/types/reservation";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { ReservationTypeIllustration } from "./ReservationTypeIllustration";

const DESCRIPTION: Record<ReservationType, string> = {
  ruangan: "Ruang kelas, ruang rapat, aula, dan galeri di gedung fakultas maupun gedung universitas.",
  kendaraan: "Kendaraan kampus untuk kegiatan organisasi dan perkuliahan di luar kampus.",
  gor: "Gedung olahraga kampus untuk latihan, pertandingan, dan acara.",
};

export interface ReservationTypePickerProps {
  /** Form link per type. A type without a link is shown as not available yet. */
  hrefs: Partial<Record<ReservationType, string>>;
}

export function ReservationTypePicker({ hrefs }: ReservationTypePickerProps) {
  return (
    <div className="flex flex-1 flex-col gap-4 min-h-0">
      <header className="flex flex-col gap-1 rounded-xl bg-primary-soft px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Image src="/icons/reservation-steps.svg" alt="" width={20} height={20} />
          Kategori Reservasi Fasilitas
        </h2>
        <p className="text-xs text-muted">Pilih jenis fasilitas yang ingin Anda pesan.</p>
      </header>

      <ul className="grid gap-4 lg:flex-1 lg:grid-cols-3">
        {RESERVATION_TYPES.map((type) => {
          const href = hrefs[type];
          const label = RESERVATION_TYPE_LABEL[type];
          return (
            <li key={type} className="flex flex-1 flex-col gap-4 rounded-2xl bg-surface p-4 shadow-card sm:p-5">
              {/* picture beside the text until lg, above it once the cards sit in a row (the sidebar leaves md too narrow for three) */}
              <div className="flex flex-1 items-center gap-4 lg:flex-col lg:items-stretch">
                <ReservationTypeIllustration type={type} />
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-base font-semibold lg:text-xl">{label}</h3>
                  <p className="text-xs leading-relaxed text-muted lg:text-sm">{DESCRIPTION[type]}</p>
                </div>
              </div>
              <div className="mt-auto">
                {href ? (
                  <Link
                    href={href}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover active:bg-primary-hover/90"
                  >
                    Pilih {label}
                  </Link>
                ) : (
                  <p className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-chip px-4 text-sm font-medium text-muted">
                    Segera hadir
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
