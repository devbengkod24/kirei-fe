"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { ReactNode, Ref } from "react";
import { FilterSelect, type FilterSelectOption } from "./FilterSelect";

export type SelectInputProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  ref?: Ref<HTMLSelectElement>;
  /** Small trigger for toolbars and pagination (e.g. "10 per halaman"). */
  compact?: boolean;
  /** Replaces the trigger look, e.g. a borderless title picker. */
  triggerClassName?: string;
  listClassName?: string;
};

const TRIGGER = {
  md: "flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-left text-sm text-ink hover:border-primary/50 focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-page disabled:text-muted aria-invalid:border-danger-strong",
  sm: "flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-1 text-left text-xs text-ink hover:bg-page disabled:cursor-not-allowed disabled:text-muted",
};

/** Reads the `<option>` children (arrays and fragments included) into list options. */
function optionsOf(children: ReactNode): FilterSelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: unknown;
        children?: ReactNode;
        disabled?: boolean;
      }>(child)
    )
      return [];
    if (child.type !== "option") return optionsOf(child.props.children);
    const label = Children.toArray(child.props.children).join("");
    const value =
      child.props.value === undefined ? label : String(child.props.value);
    return [
      { value, label, ...(child.props.disabled ? { disabled: true } : {}) },
    ];
  });
}

/**
 * Drop-in for a native `<select>`: same props and `<option>` children, so `register()` and `onChange`
 * handlers keep working, but the list is our soft-card listbox instead of the browser's popup.
 *
 * A hidden native select still holds the value: it keeps the id the label points at, takes
 * react-hook-form's ref, and fires the real change event when an option is picked.
 */
export function SelectInput({
  className = "",
  children,
  ref,
  compact = false,
  triggerClassName,
  listClassName,
  ...props
}: SelectInputProps) {
  const nativeRef = useRef<HTMLSelectElement | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  const triggerId = `${id}-trigger`;
  const options = optionsOf(children);
  const [current, setCurrent] = useState(() =>
    props.value != null
      ? String(props.value)
      : props.defaultValue != null
        ? String(props.defaultValue)
        : (options[0]?.value ?? ""),
  );
  const [labelText, setLabelText] = useState<string | undefined>(undefined);

  // Controlled selects follow their prop; register()ed ones are read back from the element after every
  // render, since react-hook-form's reset() sets it directly. Equal values bail out, so this cannot loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const next =
      props.value != null ? String(props.value) : nativeRef.current?.value;
    if (next !== undefined) setCurrent(next);
  });

  useEffect(() => {
    // The label points at the hidden select, so the trigger takes its text as its name.
    setLabelText(
      nativeRef.current?.labels?.[0]?.textContent
        ?.replace(/[*:]/g, "")
        .replace(/\s+/g, " ")
        .trim() || undefined,
    );
  }, [id]);

  const setRefs = (element: HTMLSelectElement | null) => {
    nativeRef.current = element;
    if (typeof ref === "function") ref(element);
    else if (ref) ref.current = element;
  };

  const choose = (value: string) => {
    const element = nativeRef.current;
    if (!element) return;
    element.value = value;
    setCurrent(value);
    element.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const invalid =
    props["aria-invalid"] === true || props["aria-invalid"] === "true";

  return (
    <div ref={triggerRef} className={`relative ${className}`}>
      <select
        {...props}
        id={id}
        ref={setRefs}
        aria-hidden="true"
        tabIndex={-1}
        // A click on the label lands here; hand focus to the visible trigger.
        onFocus={() => document.getElementById(triggerId)?.focus()}
        className="sr-only"
      >
        {children}
      </select>
      <FilterSelect
        id={triggerId}
        value={current}
        options={options}
        onChange={choose}
        disabled={props.disabled}
        labelledBy={props["aria-labelledby"]}
        ariaLabel={props["aria-label"] ?? labelText}
        describedBy={props["aria-describedby"]}
        invalid={invalid}
        triggerClassName={triggerClassName ?? TRIGGER[compact ? "sm" : "md"]}
        listClassName={listClassName ?? (compact ? "min-w-24" : "")}
      />
    </div>
  );
}
