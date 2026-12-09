"use client";

import { MaskIcon } from "@/components/ui/MaskIcon";

export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface GroupProps<T extends string> {
  legend: string;
  name: string;
  options: Choice<T>[];
}

const LEGEND = "mb-2 text-xs font-medium text-muted";

/** Radio buttons laid out in a row. */
export function RadioRow<T extends string>({ legend, name, options, value, onChange }: GroupProps<T> & { value: T; onChange: (value: T) => void }) {
  return (
    <fieldset>
      <legend className={LEGEND}>{legend}</legend>
      <div className="flex flex-wrap gap-x-5">
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-4 accent-secondary-strong"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Single choice shown as chips (radio inputs underneath). */
export function ChipRadios<T extends string>({ legend, name, options, value, onChange }: GroupProps<T> & { value: T; onChange: (value: T) => void }) {
  return (
    <fieldset>
      <legend className={LEGEND}>{legend}</legend>
      <div className="grid grid-cols-2 gap-1.5">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-center text-[13px] leading-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-border-focus ${
                checked
                  ? "border-transparent bg-secondary-strong font-medium text-on-primary shadow-segment"
                  : "border-border bg-surface text-ink hover:border-transparent hover:bg-secondary-soft hover:text-secondary-ink"
              }`}
            >
              <input type="radio" name={name} checked={checked} onChange={() => onChange(option.value)} className="sr-only" />
              {checked && <MaskIcon src="/icons/check.svg" size={14} className="shrink-0" />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Multiple choice as checkboxes; an empty selection is left to the caller to interpret. */
export function CheckboxGrid<T extends string>({ legend, name, options, values, onChange }: GroupProps<T> & { values: T[]; onChange: (values: T[]) => void }) {
  return (
    <fieldset>
      <legend className={LEGEND}>{legend}</legend>
      <div className="flex flex-wrap gap-x-4">
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={name}
              checked={values.includes(option.value)}
              onChange={(event) =>
                onChange(event.target.checked ? [...values, option.value] : values.filter((value) => value !== option.value))
              }
              className="size-4 accent-secondary-strong"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Footer of a filter popover form: a quiet "Reset" on the left, "Terapkan" (submit) on the right, under a hairline. */
export function FilterFormFooter({ onReset }: { onReset: () => void }) {
  return (
    <div className="-mx-5 mt-1 flex items-center justify-between gap-2 border-t border-border px-5 pt-3">
      <button
        type="button"
        onClick={onReset}
        className="min-h-11 rounded-xl px-3 text-sm font-medium text-muted transition-colors hover:bg-page hover:text-ink"
      >
        Reset
      </button>
      <button
        type="submit"
        className="min-h-11 rounded-xl bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
      >
        Terapkan
      </button>
    </div>
  );
}
