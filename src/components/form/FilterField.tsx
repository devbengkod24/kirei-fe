import { MaskIcon } from "@/components/ui/MaskIcon";
import { INPUT_CLASS } from "./Field";

/** Select inside a FilterField: borderless, with small blue text. Pass it to `SelectInput`. */
/** The box around it shows the focus ring, so the control itself draws none. */
export const FILTER_SELECT_CLASS = "min-h-10 min-w-0 border-0 bg-transparent py-1 text-sm font-medium text-ink focus-visible:outline-none";

/** Date or text input inside a FilterField, styled like the filter select. */
export const FILTER_INPUT_CLASS = `${INPUT_CLASS} ${FILTER_SELECT_CLASS}`;

export interface FilterFieldProps {
  label: string;
  htmlFor: string;
  /** Mask icon before the label, tinted secondary. */
  icon?: string;
  /**
   * `inset` (default): a page-colored box, for filters inside a card.
   * `card`: a white soft card of its own, for filters that sit on the page.
   */
  variant?: "inset" | "card";
  className?: string;
  children: React.ReactNode;
}

const VARIANT = {
  inset: "flex-1 basis-full rounded-xl bg-page px-3 sm:max-w-[233px] sm:basis-0",
  card: "rounded-2xl bg-surface px-4 shadow-card",
} as const;

/**
 * Page filter box: the label on the left and the control on the right, inside one box.
 * Used by Kelola Ruangan, Kelola Jadwal, and Reservasi Internal so their filters look the same.
 */
export function FilterField({ label, htmlFor, icon, variant = "inset", className = "", children }: FilterFieldProps) {
  return (
    <div
      className={`relative flex min-h-12 min-w-0 items-center gap-2.5 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-border-focus ${VARIANT[variant]} ${className}`}
    >
      {icon && <MaskIcon src={icon} size={18} className="shrink-0 text-secondary-ink" />}
      <label htmlFor={htmlFor} className="shrink-0 text-xs whitespace-nowrap text-muted">
        {label}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
