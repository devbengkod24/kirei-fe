"use client";

import { useState } from "react";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import type { ReservationType } from "@/types/reservation";

/** "semua" shows every type in the card; a type narrows the card to it. */
export type TypeView = ReservationType | "semua";

/** The view a dashboard card shows; only a card with two or more types can switch. */
export function useTypeView(types: readonly ReservationType[] | undefined) {
  const [view, setView] = useState<TypeView>("semua");
  const switchable = (types?.length ?? 0) > 1;
  return { view: switchable ? view : "semua", setView, switchable };
}

/** Keeps the rows of the picked type; "semua" keeps them all. */
export function rowsOfView<T extends { type: ReservationType }>(rows: T[], view: TypeView): T[] {
  return view === "semua" ? rows : rows.filter((row) => row.type === view);
}

export interface TypeViewSwitchProps {
  /** Unique per card: the radios of one switch share it. */
  name: string;
  /** Accessible name of the group, e.g. "Tampilkan permohonan untuk". */
  label: string;
  types: readonly ReservationType[];
  value: TypeView;
  onChange: (view: TypeView) => void;
}

/**
 * Small segmented switch inside a dashboard card: Semua and one option per type.
 * Looks like SegmentedNav, but the choice is local to the card instead of in the URL.
 */
export function TypeViewSwitch({ name, label, types, value, onChange }: TypeViewSwitchProps) {
  const views: TypeView[] = ["semua", ...types];
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="flex w-full gap-1 rounded-xl bg-surface p-1 shadow-card sm:inline-flex sm:w-auto">
        {views.map((option) => (
          <label
            key={option}
            className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-xs transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-focus sm:flex-none sm:px-4 ${
              value === option ? "bg-secondary-strong font-medium text-on-secondary shadow-segment" : "font-medium text-muted hover:bg-page hover:text-on-secondary"
            }`}
          >
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
            {option === "semua" ? "Semua" : RESERVATION_TYPE_LABEL[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
