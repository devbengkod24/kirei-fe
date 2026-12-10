export const INPUT_CLASS =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted hover:border-primary/50 focus-visible:border-primary disabled:bg-page aria-invalid:border-danger-strong";

/** Small uppercase label used in summaries and detail dialogs. */
export const CAPS_LABEL_CLASS = "text-[11px] tracking-wide text-primary uppercase";

export interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  /** "caps" is the small uppercase label used in detail views. */
  labelStyle?: "plain" | "caps";
  className?: string;
  children: React.ReactNode;
}

export function Field({ label, htmlFor, error, labelStyle = "plain", className = "", children }: FieldProps) {
  const labelClass =
    labelStyle === "caps" ? CAPS_LABEL_CLASS : "text-xs text-primary";

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-[11px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export { SelectInput, type SelectInputProps } from "./SelectInput";
