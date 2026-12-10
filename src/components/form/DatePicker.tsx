"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MaskIcon } from "@/components/ui/MaskIcon";
import { addDaysToKey, formatDateLongWIB, formatDateWIB, toWibDateKey, wibToIso } from "@/lib/date";

export type DatePickerVariant = "filter" | "field";

export interface DatePickerProps {
  /** Id of the trigger, so the FilterField label names it. */
  id: string;
  /** "YYYY-MM-DD", or "" when nothing is picked. */
  value: string;
  onChange: (dateKey: string) => void;
  /** Earliest pickable day, "YYYY-MM-DD"; days before it are shown but disabled. */
  min?: string;
  invalid?: boolean;
  /** Id of the error text, for aria-describedby. */
  describedBy?: string;
  /**
   * `filter`: bare trigger inside a FilterField, panel hanging from the right of the FilterField box.
   * `field`: bordered trigger like INPUT_CLASS for forms, panel hanging from the left of the field.
   */
  variant?: DatePickerVariant;
  /** Field variant only: 12px text and 8px padding, for forms whose inputs are that small. */
  compact?: boolean;
}

const TRIGGER: Record<DatePickerVariant, string> = {
  filter: "min-h-10 py-1 font-medium text-ink focus-visible:outline-none data-invalid:text-danger",
  field:
    "min-h-11 rounded-xl border border-border bg-surface py-2 text-ink hover:border-primary/50 focus-visible:border-primary data-invalid:border-danger-strong",
};

const PANEL: Record<DatePickerVariant, string> = {
  filter: "right-0",
  field: "left-0",
};

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** "YYYY-MM" of a day key. */
const monthOf = (dateKey: string) => dateKey.slice(0, 7);

function shiftMonth(month: string, by: number): string {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
}

/** The same day number in another month, clamped to that month's last day. */
function sameDayIn(dateKey: string, by: number): string {
  const month = shiftMonth(monthOf(dateKey), by);
  const [year, index] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, index, 0)).getUTCDate();
  return `${month}-${String(Math.min(Number(dateKey.slice(8)), lastDay)).padStart(2, "0")}`;
}

/** Monday-first weeks covering the month, with days of the next and previous months as null. */
function weeksOf(month: string): (string | null)[][] {
  const [year, index] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, index - 1, 1));
  const days = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(`${month}-${String(day).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

const longLabel = (dateKey: string) => formatDateLongWIB(wibToIso(dateKey, "12:00"));

/**
 * Date field: a button that opens a month calendar drawn by us, so it keeps the soft-card look and stays on
 * screen. Shared by the filter bars (through FilterDatePicker) and the forms (variant `field`).
 *
 * Keyboard follows the WAI-ARIA date picker dialog: the arrows move a day or a week, Page Up/Down a month,
 * Home/End the start or end of the week, Enter or Space picks, Escape closes and returns to the field.
 */
export function DatePicker({ id, value, onChange, min, invalid = false, describedBy, variant = "field", compact = false }: DatePickerProps) {
  const valid = KEY_PATTERN.test(value);
  const today = toWibDateKey(new Date());
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(valid ? value : today);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const dialogId = useId();
  const titleId = useId();

  const isDisabled = (dateKey: string) => Boolean(min && dateKey < min);
  const month = monthOf(focused);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)?.focus();
  }, [open, focused]);

  const openPicker = () => {
    setFocused(valid ? value : min && today < min ? min : today);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const pick = (dateKey: string) => {
    if (isDisabled(dateKey)) return;
    close();
    if (dateKey !== value) onChange(dateKey);
  };

  const onGridKeyDown = (event: React.KeyboardEvent) => {
    const weekday = (new Date(`${focused}T00:00:00Z`).getUTCDay() + 6) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDaysToKey(focused, -1),
      ArrowRight: () => addDaysToKey(focused, 1),
      ArrowUp: () => addDaysToKey(focused, -7),
      ArrowDown: () => addDaysToKey(focused, 7),
      Home: () => addDaysToKey(focused, -weekday),
      End: () => addDaysToKey(focused, 6 - weekday),
      PageUp: () => sameDayIn(focused, -1),
      PageDown: () => sameDayIn(focused, 1),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setFocused(move());
    }
  };

  const onDialogKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const [year, monthIndex] = month.split("-").map(Number);
  const navButton =
    "flex size-11 items-center justify-center rounded-xl text-ink hover:bg-page disabled:cursor-not-allowed disabled:opacity-30";
  const prevMonthDisabled = Boolean(min && shiftMonth(month, -1) < monthOf(min));

  return (
    <div ref={rootRef} className={variant === "field" ? "relative" : undefined}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 text-left ${variant === "field" && compact ? "px-2 text-xs" : variant === "field" ? "px-3 text-sm" : "text-sm"} ${TRIGGER[variant]}`}
      >
        <span className="truncate">{valid ? formatDateWIB(wibToIso(value, "12:00")) : <span className="text-muted">Pilih tanggal</span>}</span>
        <MaskIcon src="/icons/admin/caret-down.svg" size={16} className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={onDialogKeyDown}
          className={`absolute top-full ${PANEL[variant]} z-40 mt-2 w-[min(320px,calc(100vw-2rem))] rounded-2xl bg-surface p-3 shadow-lg`}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              disabled={prevMonthDisabled}
              onClick={() => setFocused(sameDayIn(focused, -1))}
              className={navButton}
            >
              <MaskIcon src="/icons/page-prev.svg" size={18} />
            </button>
            <h2 id={titleId} aria-live="polite" className="text-sm font-semibold">
              {MONTHS[monthIndex - 1]} {year}
            </h2>
            <button type="button" aria-label="Bulan berikutnya" onClick={() => setFocused(sameDayIn(focused, 1))} className={navButton}>
              <MaskIcon src="/icons/page-next.svg" size={18} />
            </button>
          </div>
          <table ref={gridRef} role="grid" aria-labelledby={titleId} onKeyDown={onGridKeyDown} className="w-full table-fixed border-collapse text-center">
            <thead>
              <tr>
                {WEEKDAYS.map((day) => (
                  <th key={day} scope="col" className="pb-1 text-[11px] font-medium text-muted">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeksOf(month).map((week, row) => (
                <tr key={row}>
                  {week.map((dateKey, column) => {
                    if (!dateKey) return <td key={column} />;
                    const selected = dateKey === value;
                    const disabled = isDisabled(dateKey);
                    return (
                      <td key={dateKey} className="p-0.5">
                        <button
                          type="button"
                          data-day={dateKey}
                          tabIndex={dateKey === focused ? 0 : -1}
                          aria-label={longLabel(dateKey)}
                          aria-pressed={selected}
                          aria-current={dateKey === today ? "date" : undefined}
                          aria-disabled={disabled || undefined}
                          onClick={() => pick(dateKey)}
                          className={`relative mx-auto flex size-10 items-center justify-center rounded-xl text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-border-focus ${
                            selected
                              ? "bg-secondary-strong font-semibold text-on-secondary"
                              : disabled
                                ? "cursor-not-allowed text-muted/50"
                                : "cursor-pointer text-ink hover:bg-secondary-soft hover:text-secondary-ink"
                          } ${dateKey === today && !selected ? "font-semibold text-secondary-ink" : ""}`}
                        >
                          {Number(dateKey.slice(8))}
                          {dateKey === today && (
                            <span
                              aria-hidden="true"
                              className={`absolute bottom-1 size-1 rounded-full ${selected ? "bg-on-secondary" : "bg-secondary-ink"}`}
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
