"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MaskIcon } from "@/components/ui/MaskIcon";

export interface FilterSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FilterSelectProps {
  /** Id of the trigger, so the FilterField label names it. */
  id: string;
  value: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Replaces the trigger's look; the default is plain text for a FilterField box. */
  triggerClassName?: string;
  /** Extra classes for the list, e.g. a min width when the trigger is narrow. */
  listClassName?: string;
  /** Names the trigger when no label points at its id. */
  labelledBy?: string;
  ariaLabel?: string;
  describedBy?: string;
  invalid?: boolean;
}

const PLAIN_TRIGGER =
  "flex min-h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 py-1 text-left text-sm font-medium text-ink focus-visible:outline-none disabled:cursor-not-allowed disabled:text-muted";

/**
 * Select-only combobox for a FilterField: a button that opens a listbox drawn by us, so the list keeps the
 * soft-card look and never runs past the screen the way a native select's popup can. The list hangs from
 * the FilterField box (which is `relative`) and spans its width.
 *
 * Keyboard follows the WAI-ARIA select-only combobox: Enter, Space, or the arrows open it; the arrows,
 * Home, and End move; Enter or Space picks; Escape closes; typing a letter jumps to the next match.
 */
export function FilterSelect({
  id,
  value,
  options,
  onChange,
  disabled = false,
  triggerClassName = PLAIN_TRIGGER,
  listClassName = "",
  labelledBy,
  ariaLabel,
  describedBy,
  invalid = false,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open)
      document
        .getElementById(optionId(active))
        ?.scrollIntoView?.({ block: "nearest" });
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const openAt = (index: number) => {
    setActive(index);
    setOpen(true);
  };

  const pick = (index: number) => {
    const option = options[index];
    if (option?.disabled) return;
    setOpen(false);
    triggerRef.current?.focus();
    if (option && option.value !== value) onChange(option.value);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openAt(selectedIndex);
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => Math.min(last, index + 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        return;
      case "Home":
        event.preventDefault();
        setActive(0);
        return;
      case "End":
        event.preventDefault();
        setActive(last);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        pick(active);
        return;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        return;
      case "Tab":
        setOpen(false);
        return;
    }
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const letter = event.key.toLowerCase();
      const order = options.map(
        (_, offset) => (active + 1 + offset) % options.length,
      );
      const match = order.find((index) =>
        options[index].label.toLowerCase().startsWith(letter),
      );
      if (match !== undefined) setActive(match);
    }
  };

  return (
    <div ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-labelledby={labelledBy}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openAt(selectedIndex))}
        onKeyDown={onKeyDown}
        className={triggerClassName}
      >
        <span className="truncate">{selected?.label ?? ""}</span>
        <MaskIcon
          src="/icons/admin/caret-down.svg"
          size={16}
          className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelledBy ?? id}
          className={`absolute inset-x-0 top-full z-40 mt-2 flex max-h-64 flex-col gap-0.5 overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-lg ${listClassName}`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onPointerDown={(event) => event.preventDefault()}
                onPointerEnter={() => setActive(index)}
                onClick={() => pick(index)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-sm ${
                  option.disabled
                    ? "cursor-not-allowed text-muted"
                    : isSelected
                      ? "font-semibold text-secondary-ink"
                      : "text-ink"
                } ${index === active && !option.disabled ? "bg-secondary-soft" : ""}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <MaskIcon
                    src="/icons/check.svg"
                    size={16}
                    className="shrink-0 text-secondary-ink"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
