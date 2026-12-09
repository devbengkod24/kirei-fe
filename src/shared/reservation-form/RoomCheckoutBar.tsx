"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export interface RoomCheckoutChip {
  key: string;
  roomCode: string;
  startTime: string;
  endTime: string;
}

export interface RoomCheckoutBarProps {
  chips: RoomCheckoutChip[];
  onRemove: (index: number) => void;
  onReview: () => void;
  rules: string[];
  error?: string;
  approver?: string | null;
}

const displayTime = (time: string) => time.replace(":", ".");

/**
 * Sticky bottom checkout bar for room reservations: removable slot chips on the left,
 * rules info modal trigger and review CTA on the right.
 */
export function RoomCheckoutBar({
  chips,
  onRemove,
  onReview,
  rules,
  error,
  approver,
}: RoomCheckoutBarProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      <section
        aria-label="Ringkasan pilihan slot"
        className="sticky bottom-0 z-20 shrink-0 rounded-lg border border-border bg-surface p-3 shadow-sm"
      >
        {error && (
          <p role="alert" className="mb-2 text-xs text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {chips.length === 0 ? (
              <p className="text-xs text-muted">
                Belum ada slot dipilih. Pilih beberapa ruangan dan/atau jam pada lantai ini (maks. 5 ruangan x 3 slot).
              </p>
            ) : (
              <>
                {chips.map((chip, index) => {
                  const range = `${displayTime(chip.startTime)} - ${displayTime(chip.endTime)}`;
                  return (
                    <span
                      key={chip.key}
                      className="inline-flex items-center gap-1 rounded-xl border border-primary/25 bg-primary-soft py-1 pr-1 pl-2.5 text-xs font-medium text-primary"
                    >
                      <span className="tabular-nums">
                        {chip.roomCode} · {range}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(index)}
                        aria-label={`Hapus pilihan ${chip.roomCode} ${range} WIB`}
                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-sm leading-none text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </span>
                  );
                })}
                {approver && (
                  <span className="text-[11px] text-primary">
                    Disetujui admin {approver}.
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            {rules.length > 0 && (
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                aria-label="Peraturan Reservasi"
                aria-haspopup="dialog"
                aria-expanded={rulesOpen}
                title="Peraturan Reservasi"
                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-primary transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M12 11v5M12 8h.01" />
                </svg>
              </button>
            )}
            <Button
              type="button"
              disabled={chips.length === 0}
              onClick={onReview}
              className="min-h-11 px-5"
            >
              {chips.length === 0 ? "Pilih slot kosong pada kalender" : `Tinjau (${chips.length})`}
            </Button>
          </div>
        </div>
      </section>

      {rulesOpen && (
        <Modal
          open
          onClose={() => setRulesOpen(false)}
          title="Peraturan Reservasi"
          footer={
            <Button variant="primary" onClick={() => setRulesOpen(false)}>
              Tutup
            </Button>
          }
        >
          <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-5 text-ink">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </Modal>
      )}
    </>
  );
}
