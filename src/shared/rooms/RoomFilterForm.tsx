"use client";

import { useState } from "react";
import { ChipRadios } from "@/components/form/ChoiceGroups";
import { Field, SelectInput } from "@/components/form/Field";
import { Button } from "@/components/ui/Button";
import type { Building, RoomType } from "@/types/room";
import { ROOM_TYPE_LABEL } from "./room-labels";
import type { RoomFilters, RoomStatusFilter } from "./roomFilters";

/** Everything the Filter popover picks; the code search stays in the toolbar. */
export type RoomFilterValue = Omit<RoomFilters, "query">;

export const defaultRoomFilter = (buildings: Building[]): RoomFilterValue => ({
  buildingId: buildings[0]?.id ?? "",
  floor: "semua",
  type: "semua",
  status: "semua",
});

export const isDefaultRoomFilter = (value: RoomFilterValue, buildings: Building[]) => {
  const initial = defaultRoomFilter(buildings);
  return (
    value.buildingId === initial.buildingId &&
    value.floor === initial.floor &&
    value.type === initial.type &&
    value.status === initial.status
  );
};

const TYPE_OPTIONS = [
  { value: "semua" as const, label: "Semua" },
  ...Object.entries(ROOM_TYPE_LABEL).map(([value, label]) => ({ value: value as RoomType, label })),
];

const STATUS_OPTIONS: { value: RoomStatusFilter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Tidak aktif" },
];

export interface RoomFilterFormProps {
  value: RoomFilterValue;
  buildings: Building[];
  onApply: (value: RoomFilterValue) => void;
}

/** Edits a draft; nothing changes in the table until "Terapkan". */
export function RoomFilterForm({ value, buildings, onApply }: RoomFilterFormProps) {
  const [draft, setDraft] = useState(value);
  const floors = buildings.find((item) => item.id === draft.buildingId)?.floors ?? [];
  const floorOptions = [
    { value: "semua", label: "Semua" },
    ...floors.map((floor) => ({ value: String(floor), label: String(floor) })),
  ];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
      className="flex flex-col gap-3"
    >
      {/* Admin gedung usually manages one building, so there is nothing to pick. */}
      {buildings.length > 1 && (
        <Field label="Gedung" htmlFor="room-filter-building">
          <SelectInput
            id="room-filter-building"
            value={draft.buildingId}
            onChange={(event) => setDraft({ ...draft, buildingId: event.target.value, floor: "semua" })}
          >
            {buildings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectInput>
        </Field>
      )}
      {floors.length > 0 && (
        <ChipRadios
          legend="Lantai"
          name="room-filter-floor"
          options={floorOptions}
          value={String(draft.floor)}
          onChange={(floor) => setDraft({ ...draft, floor: floor === "semua" ? "semua" : Number(floor) })}
        />
      )}
      <ChipRadios
        legend="Tipe"
        name="room-filter-type"
        options={TYPE_OPTIONS}
        value={draft.type}
        onChange={(type) => setDraft({ ...draft, type })}
      />
      <ChipRadios
        legend="Status"
        name="room-filter-status"
        options={STATUS_OPTIONS}
        value={draft.status}
        onChange={(status) => setDraft({ ...draft, status })}
      />
      <div className="mt-2 flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => {
            const initial = defaultRoomFilter(buildings);
            setDraft(initial);
            onApply(initial);
          }}
        >
          Reset
        </Button>
        <Button type="submit">Terapkan</Button>
      </div>
    </form>
  );
}
