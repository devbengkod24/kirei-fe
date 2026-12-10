import { MaskIcon } from "@/components/ui/MaskIcon";

export interface ReservationStep {
  label: string;
  icon: string;
  size: number;
}

const DATE = { icon: "/icons/calendar-outline.svg", size: 16 };
const TIME = { icon: "/icons/clock-outline.svg", size: 16 };
const UPLOAD = { label: "Upload berkas", icon: "/icons/sticky-note.svg", size: 16 };

/** Steps shown above the booking forms that have a schedule; the vehicle form is short enough without. */
export const STEPS_BY_TYPE = {
  ruangan: [
    { label: "Pilih lokasi & tanggal", ...DATE },
    { label: "Klik slot kosong pada kalender untuk memilih ruangan dan jam", icon: "/icons/classroom.svg", size: 19 },
    UPLOAD,
  ],
  // Single-building room reservation (Admin Gedung): building is fixed, so only floor & date are picked.
  ruanganInternal: [
    { label: "Pilih lantai & tanggal", ...DATE },
    { label: "Klik slot kosong pada kalender untuk memilih ruangan dan jam", icon: "/icons/classroom.svg", size: 19 },
  ],
  gor: [
    { label: "Pilih tanggal", ...DATE },
    { label: "Pilih jam yang tersedia", ...TIME },
    { label: "Isi jenis kegiatan", icon: "/icons/sticky-note.svg", size: 16 },
    UPLOAD,
  ],
} satisfies Record<string, ReservationStep[]>;

/**
 * Static guide above the schedule; the steps themselves are the fields on the page. Numbered lavender
 * circles joined by an arrow: right from sm, down below it, where the steps stack.
 */
export function ReservationSteps({ steps, className = "" }: { steps: ReservationStep[]; className?: string }) {
  return (
    <section aria-labelledby="reservation-steps-title" className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-center gap-2">
        <MaskIcon src="/icons/reservation-steps.svg" size={20} className="text-secondary-ink" />
        <h2 id="reservation-steps-title" className="text-base font-semibold">
          Tahapan Reservasi
        </h2>
      </div>
      <ol className="flex flex-col gap-1 text-sm font-medium sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
        {steps.map((step, index) => (
          <li key={step.label} className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
            {index > 0 && (
              <MaskIcon src="/icons/step-arrow.svg" size={18} className="ml-0.5 rotate-90 text-secondary-ink sm:ml-0 sm:rotate-0" />
            )}
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary-strong text-xs font-semibold text-on-secondary"
              >
                {index + 1}
              </span>
              <span>{step.label}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
