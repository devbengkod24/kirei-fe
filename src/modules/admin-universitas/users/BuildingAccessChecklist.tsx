"use client";

import { Badge } from "@/components/ui/Badge";
import { isGorBuilding } from "@/shared/facilities/buildingKind";
import type { Building } from "@/types/facility";

export interface BuildingAccessChecklistProps {
  buildings: Building[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  error?: string;
  label?: string;
}

/** Multi-building/GOR assignment checklist for Admin Gedung accounts (excludes BIUM-locked buildings). */
export function BuildingAccessChecklist({
  buildings,
  selectedIds,
  onChange,
  error,
  label = "Hak akses gedung & GOR",
}: BuildingAccessChecklistProps) {
  const assignable = buildings.filter((building) => !building.lockedToUniversity);
  const lockedNames = buildings.filter((building) => building.lockedToUniversity).map((building) => building.name);
  const selectedSet = new Set(selectedIds);

  const toggle = (buildingId: string) => {
    const next = selectedSet.has(buildingId)
      ? selectedIds.filter((id) => id !== buildingId)
      : [...selectedIds, buildingId];
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium">{label}</legend>
      {assignable.length === 0 ? (
        <p className="rounded-md border border-border bg-page px-3 py-2 text-xs text-muted">
          Belum ada gedung atau GOR yang bisa ditugaskan. Tambahkan terlebih dahulu di menu Kelola Gedung.
        </p>
      ) : (
        <div className="grid max-h-52 gap-1.5 overflow-y-auto rounded-md border border-border bg-page p-2 sm:grid-cols-2">
          {assignable.map((building) => {
            const checked = selectedSet.has(building.id);
            const gor = isGorBuilding(building);
            return (
              <label
                key={building.id}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-focus ${
                  checked ? "border-primary bg-primary-soft font-medium text-primary" : "border-border bg-surface text-ink hover:bg-page"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(building.id)}
                    className="size-4 shrink-0 cursor-pointer accent-primary"
                  />
                  <span className="truncate">{building.name}</span>
                </span>
                <Badge tone={gor ? "primary" : "neutral"} size="sm">
                  {gor ? "GOR" : "Gedung"}
                </Badge>
              </label>
            );
          })}
        </div>
      )}
      {lockedNames.length > 0 && (
        <p className="text-[11px] text-muted">
          {lockedNames.join(", ")} dikelola langsung oleh Admin Universitas (BIUM) sehingga tidak ditugaskan ke Admin Gedung.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
