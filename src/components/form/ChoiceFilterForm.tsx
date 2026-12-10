"use client";

import { useState } from "react";
import { ChipRadios, FilterFormFooter, type Choice } from "./ChoiceGroups";

export interface ChoiceFilterGroup<K extends string> {
  key: K;
  legend: string;
  options: Choice<string>[];
}

export type ChoiceFilterValue<K extends string> = Record<K, string>;

export interface ChoiceFilterFormProps<K extends string> {
  /** Used to name the radio groups, e.g. "vehicle-filter". */
  name: string;
  groups: ChoiceFilterGroup<K>[];
  value: ChoiceFilterValue<K>;
  /** What "Reset" goes back to. */
  defaults: ChoiceFilterValue<K>;
  onApply: (value: ChoiceFilterValue<K>) => void;
}

export const isDefaultChoiceFilter = <K extends string>(value: ChoiceFilterValue<K>, defaults: ChoiceFilterValue<K>) =>
  (Object.keys(defaults) as K[]).every((key) => value[key] === defaults[key]);

/** How many groups differ from their default, for the badge on the Filter button. */
export const countChoiceFilterChanges = <K extends string>(value: ChoiceFilterValue<K>, defaults: ChoiceFilterValue<K>) =>
  (Object.keys(defaults) as K[]).filter((key) => value[key] !== defaults[key]).length;

/** Filter popover body made of chip groups. Edits a draft; nothing changes in the list until "Terapkan". */
export function ChoiceFilterForm<K extends string>({ name, groups, value, defaults, onApply }: ChoiceFilterFormProps<K>) {
  const [draft, setDraft] = useState(value);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
      className="flex flex-col gap-4"
    >
      {groups.map((group) => (
        <ChipRadios
          key={group.key}
          legend={group.legend}
          name={`${name}-${group.key}`}
          options={group.options}
          value={draft[group.key]}
          onChange={(next) => setDraft({ ...draft, [group.key]: next })}
        />
      ))}
      <FilterFormFooter
        onReset={() => {
            setDraft(defaults);
            onApply(defaults);
        }}
      />
    </form>
  );
}
