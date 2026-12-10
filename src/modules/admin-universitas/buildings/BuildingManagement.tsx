"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { ChoiceFilterForm, countChoiceFilterChanges, isDefaultChoiceFilter, type ChoiceFilterGroup } from "@/components/form/ChoiceFilterForm";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { FilterPopoverButton } from "@/components/ui/FilterPopoverButton";
import { ListToolbar, TOOLBAR_ACTION_CLASS } from "@/components/ui/ListToolbar";
import { Pagination } from "@/components/ui/Pagination";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { Toast } from "@/components/ui/Toast";
import { useLiveState } from "@/hooks/useLiveData";
import { usePagination } from "@/hooks/usePagination";
import { buildingKindOf } from "@/shared/facilities/buildingKind";
import { buildingsSchema, LIVE_NAMES } from "@/shared/live-data/liveSchemas";
import type { Building, BuildingKind } from "@/types/facility";
import type { Fakultas } from "@/types/fakultas";
import type { ManagedUser } from "@/types/managedUser";
import { managedUsersSchema } from "../users/userSchema";
import { BuildingDialog } from "./BuildingDialog";
import { formatFloorNumbers, searchBuildings, toManagedBuilding, type BuildingValues } from "./buildingSchema";

export interface BuildingManagementProps {
  buildings: Building[];
  admins: ManagedUser[];
  fakultasOptions: Fakultas[];
}

const TH = `${TABLE_HEAD_CELL} text-left`;
const TD = TABLE_CELL;

const FILTER_GROUPS: ChoiceFilterGroup<"kind" | "status">[] = [
  {
    key: "kind",
    legend: "Jenis",
    options: [
      { value: "semua", label: "Semua" },
      { value: "gedung", label: "Gedung" },
      { value: "gor", label: "GOR" },
    ],
  },
  {
    key: "status",
    legend: "Status",
    options: [
      { value: "semua", label: "Semua" },
      { value: "aktif", label: "Aktif" },
      { value: "nonaktif", label: "Tidak aktif" },
    ],
  },
];
const DEFAULT_FILTER = { kind: "semua", status: "semua" };

function KindBadge({ kind, size = "md" }: { kind: BuildingKind; size?: "sm" | "md" }) {
  return (
    <Badge tone={kind === "gor" ? "primary" : "neutral"} size={size}>
      {kind === "gor" ? "GOR" : "Gedung"}
    </Badge>
  );
}

function StatusBadge({ isActive, size = "md" }: { isActive: boolean; size?: "sm" | "md" }) {
  return (
    <Badge tone={isActive ? "success" : "danger"} size={size} className="uppercase">
      {isActive ? "Aktif" : "Tidak aktif"}
    </Badge>
  );
}

/** Kelola Gedung: manage buildings and GOR, view assigned managing admins, and create new ones. */
export function BuildingManagement({ buildings: initial, admins: initialAdmins, fakultasOptions }: BuildingManagementProps) {
  const [buildings, setBuildings] = useLiveState(LIVE_NAMES.buildings, buildingsSchema, initial);
  const [admins] = useLiveState("users-admin_gedung", managedUsersSchema, initialAdmins);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(DEFAULT_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [editing, setEditing] = useState<Building | null | undefined>(undefined);
  const [notice, setNotice] = useState("");
  const searchId = useId();

  const adminsByBuildingId = useMemo(() => {
    const map = new Map<string, ManagedUser[]>();
    for (const admin of admins) {
      for (const buildingId of admin.buildingIds ?? []) {
        const current = map.get(buildingId) ?? [];
        current.push(admin);
        map.set(buildingId, current);
      }
    }
    return map;
  }, [admins]);

  const adminTextByBuildingId = useMemo(() => {
    const map = new Map<string, string>();
    for (const building of buildings) {
      if (building.lockedToUniversity) {
        map.set(building.id, "Admin Universitas BIUM");
      } else {
        const list = adminsByBuildingId.get(building.id) ?? [];
        map.set(building.id, list.map((item) => `${item.name} ${item.email}`).join(" "));
      }
    }
    return map;
  }, [buildings, adminsByBuildingId]);

  const filtered = useMemo(() => {
    const matching = buildings.filter(
      (building) =>
        (filter.kind === "semua" || buildingKindOf(building) === filter.kind) &&
        (filter.status === "semua" || (building.isActive ?? true) === (filter.status === "aktif")),
    );
    return searchBuildings(matching, query, adminTextByBuildingId);
  }, [buildings, filter, query, adminTextByBuildingId]);

  const paging = usePagination(filtered, 10);

  const editButton = (building: Building) => (
    <button
      type="button"
      onClick={() => setEditing(building)}
      aria-label={`Edit ${building.name}`}
      className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-border transition-colors hover:bg-page"
    >
      <Image src="/icons/admin/view.svg" alt="" width={14} height={11} />
    </button>
  );

  const save = (values: BuildingValues) => {
    if (editing) {
      const updated = toManagedBuilding(values, editing, fakultasOptions, editing.id);
      setBuildings(buildings.map((item) => (item.id === editing.id ? updated : item)));
      setNotice(`Data ${updated.name} berhasil diperbarui.`);
    } else {
      const slug = values.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const id = `${slug || values.kind}-${Date.now().toString(36)}`;
      const created = toManagedBuilding(values, null, fakultasOptions, id);
      setBuildings([created, ...buildings]);
      setQuery("");
      setFilter(DEFAULT_FILTER);
      paging.setPage(1);
      setNotice(
        `${created.name} (${created.kind === "gor" ? "GOR" : "Gedung"}) ditambahkan. Tugaskan admin pengelola di Kelola Pengguna bila diperlukan.`,
      );
    }
    setEditing(undefined);
  };

  const renderManagerCell = (building: Building) => {
    if (building.lockedToUniversity) {
      return (
        <div className="flex flex-col gap-0.5">
          <Badge tone="warning" size="sm">
            Admin Universitas (BIUM)
          </Badge>
          <span className="text-[11px] text-muted">Seluruh ruangan dikunci ke BIUM</span>
        </div>
      );
    }
    const assigned = adminsByBuildingId.get(building.id) ?? [];
    if (assigned.length === 0) {
      return <span className="text-xs text-muted">Belum ditugaskan</span>;
    }
    return (
      <div className="flex flex-col gap-0.5 text-xs">
        {assigned.map((admin) => (
          <span key={admin.id} className="truncate">
            {admin.email}
          </span>
        ))}
      </div>
    );
  };

  const floorSummary = (building: Building) =>
    buildingKindOf(building) === "gor"
      ? "Arena GOR"
      : building.floors.length > 0
        ? `${building.floors.length} lantai (${formatFloorNumbers(building.floors)})`
        : "Belum ada lantai";

  return (
    <>
      <Toast message={notice} onDismiss={() => setNotice("")} />
      <Card as="section" aria-labelledby="buildings-title" className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="buildings-title" className="text-base font-semibold">
          Daftar Gedung dan GOR
        </h2>
        <ListToolbar
          search={{
            id: searchId,
            label: "Cari gedung atau GOR",
            value: query,
            placeholder: "Cari gedung, admin",
            onChange: (value) => {
              setQuery(value);
              paging.setPage(1);
            },
          }}
          actions={
            <button type="button" onClick={() => setEditing(null)} className={TOOLBAR_ACTION_CLASS}>
              <Image src="/icons/admin/plus.svg" alt="" width={14} height={14} />
              Tambah Gedung / GOR
            </button>
          }
          filter={
            <FilterPopoverButton
              open={filterOpen}
              onOpenChange={setFilterOpen}
              label="Filter gedung"
              active={!isDefaultChoiceFilter(filter, DEFAULT_FILTER)}
              activeCount={countChoiceFilterChanges(filter, DEFAULT_FILTER)}
            >
              <ChoiceFilterForm
                name="building-filter"
                groups={FILTER_GROUPS}
                value={filter}
                defaults={DEFAULT_FILTER}
                onApply={(next) => {
                  setFilter(next);
                  paging.setPage(1);
                  setFilterOpen(false);
                }}
              />
            </FilterPopoverButton>
          }
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted">
          {buildings.length === 0
            ? "Belum ada data gedung atau GOR."
            : `Tidak ada fasilitas yang cocok dengan filter${query.trim() ? ` "${query.trim()}"` : ""}.`}
        </p>
      ) : (
        <>
          <table className={`hidden ${TABLE} text-left lg:table`}>
            <caption className="sr-only">Daftar gedung dan GOR kampus</caption>
            <thead>
              <tr className={TABLE_ROW}>
                <th scope="col" className={TH}>No</th>
                <th scope="col" className={TH}>Nama</th>
                <th scope="col" className={TH}>Jenis</th>
                <th scope="col" className={TH}>Lantai / Unit</th>
                <th scope="col" className={TH}>Admin Pengelola</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paging.items.map((building, index) => {
                const kind = buildingKindOf(building);
                return (
                  <tr key={building.id} className={TABLE_ROW}>
                    <td className={TD}>{(paging.page - 1) * paging.pageSize + index + 1}</td>
                    <td className={TD}>
                      <div className="flex flex-col">
                        <span className="font-medium">{building.name}</span>
                        {building.fakultasName && <span className="text-xs text-muted">{building.fakultasName}</span>}
                      </div>
                    </td>
                    <td className={TD}>
                      <KindBadge kind={kind} />
                    </td>
                    <td className={TD}>{floorSummary(building)}</td>
                    <td className={TD}>{renderManagerCell(building)}</td>
                    <td className={TD}>
                      <StatusBadge isActive={building.isActive ?? true} />
                    </td>
                    <td className={TD}>{editButton(building)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <ul className="flex flex-col lg:hidden">
            {paging.items.map((building) => {
              const kind = buildingKindOf(building);
              return (
                <li key={building.id} className="flex items-start justify-between gap-3 border-b border-border py-3 first:pt-0">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium break-words">{building.name}</span>
                      <KindBadge kind={kind} size="sm" />
                      <StatusBadge isActive={building.isActive ?? true} size="sm" />
                    </div>
                    <span className="text-xs text-muted">
                      {floorSummary(building)}
                      {building.fakultasName ? ` · ${building.fakultasName}` : ""}
                    </span>
                    {renderManagerCell(building)}
                  </div>
                  {editButton(building)}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Pagination
        page={paging.page}
        pageCount={paging.pageCount}
        pageSize={paging.pageSize}
        onPageChange={paging.setPage}
        onPageSizeChange={paging.setPageSize}
      />

      {editing !== undefined && (
        <BuildingDialog
          building={editing}
          existing={buildings}
          fakultasOptions={fakultasOptions}
          onClose={() => setEditing(undefined)}
          onSave={save}
        />
      )}
      </Card>
    </>
  );
}
