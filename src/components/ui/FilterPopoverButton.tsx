"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Popover } from "./Popover";

/** Primary compact toolbar action button styling (used by filter toggles and table action buttons). */
export const TOOLBAR_BUTTON_CLASS =
  "flex min-h-11 items-center gap-1 rounded-md bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary-hover";

export interface FilterPopoverButtonProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name for the popover panel. */
  label: string;
  active?: boolean;
  buttonLabel?: string;
  iconSrc?: string;
  children: ReactNode;
}

/** Primary filter button with optional active pill badge that toggles a Popover panel. */
export function FilterPopoverButton({
  open,
  onOpenChange,
  label,
  active = false,
  buttonLabel = "Filter",
  iconSrc = "/icons/admin/filter.svg",
  children,
}: FilterPopoverButtonProps) {
  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      label={label}
      triggerClassName={TOOLBAR_BUTTON_CLASS}
      trigger={
        <>
          <Image src={iconSrc} alt="" width={14} height={14} />
          {buttonLabel}
          {active && <span className="sr-only"> (aktif)</span>}
          {active && (
            <span aria-hidden="true" className="ml-1 rounded-sm bg-surface px-1 text-[10px] text-primary">
              aktif
            </span>
          )}
        </>
      }
    >
      {children}
    </Popover>
  );
}
