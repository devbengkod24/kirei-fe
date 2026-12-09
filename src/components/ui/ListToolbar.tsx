import type { ReactNode } from "react";
import { INPUT_CLASS } from "@/components/form/Field";
import { TOOLBAR_BUTTON_CLASS } from "./FilterPopoverButton";

/** The main action of a list page ("Tambah …"): stretches across its row below `lg`, its own size from `lg`. */
export const TOOLBAR_ACTION_CLASS = `${TOOLBAR_BUTTON_CLASS} flex-1 justify-center whitespace-nowrap lg:flex-none`;

export interface ListToolbarSearch {
  id: string;
  /** Screen-reader label of the search box. */
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export interface ListToolbarProps {
  search: ListToolbarSearch;
  /** The `FilterPopoverButton`, placed right after the search box. */
  filter?: ReactNode;
  /** Buttons or links, main action ("Tambah …") last so it sits at the far right. */
  actions?: ReactNode;
}

/**
 * Right side of a list card header: search and Filter together, then the actions, main action at the far right.
 * Mobile first: search and Filter share the first row (Filter at its right edge, so the `right-0` popover
 * opens inside the screen) and the actions fill the row below. From `lg` it is one row when it fits,
 * and still wraps (right-aligned) instead of overflowing when it does not.
 */
export function ListToolbar({ search, filter, actions }: ListToolbarProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-end gap-2 lg:w-auto">
      <div className="flex w-full items-center gap-2 lg:w-auto">
        <label htmlFor={search.id} className="sr-only">
          {search.label}
        </label>
        <input
          id={search.id}
          type="search"
          value={search.value}
          onChange={(event) => search.onChange(event.target.value)}
          placeholder={search.placeholder}
          className={`${INPUT_CLASS} min-w-0 flex-1 lg:w-64 lg:flex-none`}
        />
        {filter}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center justify-end gap-2 lg:w-auto">{actions}</div>}
    </div>
  );
}
