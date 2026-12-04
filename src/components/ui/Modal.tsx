"use client";

import { useId } from "react";
import { useModalDialog } from "@/hooks/useModalDialog";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Short tag beside the title, e.g. a code. Part of the dialog's accessible name. */
  titleAside?: React.ReactNode;
  children: React.ReactNode;
  /** Buttons row under the content, right-aligned. */
  footer?: React.ReactNode;
  /** "medium" fits a two-column form; "wide" fits side-by-side panels. */
  size?: "default" | "medium" | "wide";
  className?: string;
}

const WIDTH = {
  default: "w-[min(29rem,calc(100vw-2rem))]",
  medium: "w-[min(40rem,calc(100vw-2rem))]",
  wide: "w-[min(56rem,calc(100vw-2rem))]",
};

/**
 * Controlled modal on the native <dialog>: focus stays inside, Escape closes it, and the
 * opener gets focus back on close. Clicking the backdrop closes it too.
 */
export function Modal({ open, onClose, title, titleAside, children, footer, size = "default", className = "" }: ModalProps) {
  const ref = useModalDialog(open, onClose);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] ${WIDTH[size]} rounded-lg border border-border bg-surface p-0 text-ink backdrop:bg-ink/40 ${className}`}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
          <h2 id={titleId} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 text-xl font-semibold">
            {title}
            {titleAside}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-primary-soft active:bg-border"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
        {footer && <div className="flex flex-wrap items-center justify-end gap-2">{footer}</div>}
      </div>
    </dialog>
  );
}
