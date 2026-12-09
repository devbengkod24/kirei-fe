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
import { isGorBuilding } from "@/shared/facilities/buildingKind";
import { useLiveBuildings } from "@/shared/live-data/useLiveFacilities";
import type { Fakultas } from "@/types/fakultas";
import type { Building } from "@/types/facility";
import type { ManagedRole, ManagedUser } from "@/types/managedUser";
import { AddUserDialog } from "./AddUserDialog";
import { UserDetailDialog } from "./UserDetailDialog";
import { managedUsersSchema, searchUsers, toManagedUser } from "./userSchema";
import { placeAccountName, USER_TABS } from "./userTabs";
import { UserTabsNav } from "./UserTabsNav";

export interface UserManagementProps {
  role: ManagedRole;
  users: ManagedUser[];
  fakultasOptions: Fakultas[];
  /** Buildings and GOR, to show and pick where Admin Gedung and Operator work. */
  buildings: Building[];
}

const TH = `${TABLE_HEAD_CELL} text-left`;
const TD = TABLE_CELL;

const FILTER_GROUPS: ChoiceFilterGroup<"status">[] = [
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
const DEFAULT_FILTER = { status: "semua" };

/** Long addresses may only wrap before the "@", never in the middle of a name or domain. */
function Email({ address }: { address: string }) {
  const at = address.indexOf("@");
  if (at < 0) return address;
  return (
    <>
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </>
  );
}

function StatusBadge({ isActive, size = "md" }: { isActive: boolean; size?: "sm" | "md" }) {
  return (
    <Badge tone={isActive ? "success" : "danger"} size={size} className="uppercase">
      {isActive ? "Aktif" : "Tidak aktif"}
    </Badge>
  );
}

/** Accounts of one kind: search, add, switch on/off, assign buildings, and set a new password. */
export function UserManagement({ role, users: initial, fakultasOptions, buildings: serverBuildings }: UserManagementProps) {
  // "Empty" data mode: the accounts of this kind and the saved buildings/floor plans are kept in this browser.
  const [users, setUsers] = useLiveState(`users-${role}`, managedUsersSchema, initial);
  const buildings = useLiveBuildings(serverBuildings);
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<ManagedUser | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const searchId = useId();

  const buildingById = useMemo(() => new Map(buildings.map((building) => [building.id, building])), [buildings]);
  const buildingNameById = useMemo(
    () => new Map(buildings.map((building) => [building.id, building.name])),
    [buildings],
  );
  const [filter, setFilter] = useState(DEFAULT_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const visible = searchUsers(users, query, buildingNameById).filter(
    (user) => filter.status === "semua" || user.isActive === (filter.status === "aktif"),
  );
  const paging = usePagination(visible, 10);
  const { label, fields } = USER_TABS[role];

  const fakultasById = new Map(fakultasOptions.map((fakultas) => [fakultas.id, fakultas]));
  const fakultasOf = (user: ManagedUser) => (user.fakultasId ? fakultasById.get(user.fakultasId) : undefined);
  const assignedBuildingsOf = (user: ManagedUser) =>
    (user.buildingIds ?? [])
      .map((id) => buildingById.get(id))
      .filter((item): item is Building => item !== undefined);
  const buildingTextOf = (user: ManagedUser) => {
    const names = assignedBuildingsOf(user).map((item) => item.name);
    return names.length > 0 ? names.join(", ") : undefined;
  };
  const floorOf = (user: ManagedUser) => {
    if (!user.floor) return undefined;
    const building = buildingById.get(user.floor.buildingId);
    const floor = building?.floors.find((item) => item.id === user.floor?.floorId);
    return building && floor ? `${building.name} · Lantai ${floor.number}` : undefined;
  };
  const placementOf = (user: ManagedUser) => {
    if (fields.floor) return floorOf(user);
    if (fields.building) return buildingTextOf(user);
    return fakultasOf(user)?.name;
  };

  const viewButton = (user: ManagedUser) => (
    <button
      type="button"
      onClick={() => setViewing(user)}
      aria-label={`Lihat detail ${user.name}`}
      className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-border transition-colors hover:bg-page"
    >
      <Image src="/icons/admin/view.svg" alt="" width={14} height={11} />
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <Toast message={notice} onDismiss={() => setNotice("")} />
      <UserTabsNav active={role} />

      <Card as="section" aria-labelledby="users-title" className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="users-title" className="text-base font-semibold">
            {label}
          </h2>
          <ListToolbar
            search={{
              id: searchId,
              label: `Cari ${label.toLowerCase()}`,
              value: query,
              placeholder: fields.npp ? "Cari nama, email, NPP" : fields.name ? "Cari nama atau email" : "Cari gedung, GOR, email",
              onChange: (value) => {
                setQuery(value);
                paging.setPage(1);
              },
            }}
            actions={
              <button type="button" onClick={() => setAdding(true)} className={TOOLBAR_ACTION_CLASS}>
                <Image src="/icons/admin/plus.svg" alt="" width={14} height={14} />
                Tambah {label}
              </button>
            }
            filter={
              <FilterPopoverButton
                open={filterOpen}
                onOpenChange={setFilterOpen}
                label={`Filter ${label.toLowerCase()}`}
                active={!isDefaultChoiceFilter(filter, DEFAULT_FILTER)}
                activeCount={countChoiceFilterChanges(filter, DEFAULT_FILTER)}
              >
                <ChoiceFilterForm
                  name="user-filter"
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

        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">
            {users.length === 0 ? `Belum ada akun ${label.toLowerCase()}.` : query.trim()
              ? `Tidak ada ${label.toLowerCase()} yang cocok dengan "${query.trim()}".`
              : `Tidak ada ${label.toLowerCase()} yang cocok dengan filter.`}
          </p>
        ) : (
          <>
            <table className={`hidden ${TABLE} text-left lg:table`}>
              <caption className="sr-only">Daftar akun {label.toLowerCase()}</caption>
              <thead>
                <tr className={TABLE_ROW}>
                  <th scope="col" className={TH}>No</th>
                  {fields.name && <th scope="col" className={TH}>Nama</th>}
                  {fields.npp && <th scope="col" className={TH}>NPP</th>}
                  <th scope="col" className={TH}>Email</th>
                  {fields.fakultas && <th scope="col" className={TH}>Fakultas</th>}
                  {fields.building && <th scope="col" className={TH}>Hak Akses Gedung</th>}
                  {fields.floor && <th scope="col" className={TH}>Tempat tugas</th>}
                  <th scope="col" className={TH}>Status</th>
                  <th scope="col" className={TH}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paging.items.map((user, index) => (
                  <tr key={user.id} className={TABLE_ROW}>
                    <td className={TD}>{(paging.page - 1) * paging.pageSize + index + 1}</td>
                    {fields.name && <td className={TD}>{user.name}</td>}
                    {fields.npp && <td className={`${TD} tabular-nums`}>{user.npp}</td>}
                    <td className={TD}>
                      <Email address={user.email} />
                    </td>
                    {fields.fakultas && (
                      <td className={`${TD} whitespace-nowrap`} title={fakultasOf(user)?.name}>
                        {fakultasOf(user)?.shortName ?? "-"}
                      </td>
                    )}
                    {fields.building && (
                      <td className={TD}>
                        {assignedBuildingsOf(user).length === 0 ? (
                          <span className="text-xs text-muted">Belum ditugaskan</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {assignedBuildingsOf(user).map((building) => (
                              <Badge key={building.id} tone={isGorBuilding(building) ? "primary" : "neutral"} size="sm">
                                {building.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                    )}
                    {fields.floor && <td className={TD}>{floorOf(user) ?? "-"}</td>}
                    <td className={TD}>
                      <StatusBadge isActive={user.isActive} />
                    </td>
                    <td className={TD}>{viewButton(user)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Below lg the table becomes a list, like the other admin tables. */}
            <ul className="flex flex-col lg:hidden">
              {paging.items.map((user) => (
                <li key={user.id} className="flex items-start justify-between gap-3 border-b border-border py-3 first:pt-0">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-sm font-medium break-words">{user.name}</span>
                    <span className="text-xs text-muted">
                      <Email address={user.email} />
                    </span>
                    {fields.name && (fields.npp || placementOf(user)) && (
                      <span className="text-xs text-muted">
                        {[fields.npp && user.npp && `NPP ${user.npp}`, placementOf(user)].filter(Boolean).join(" · ")}
                      </span>
                    )}
                    {fields.building && buildingTextOf(user) && (
                      <span className="text-xs text-muted">Gedung: {buildingTextOf(user)}</span>
                    )}
                    <StatusBadge isActive={user.isActive} size="sm" />
                  </div>
                  {viewButton(user)}
                </li>
              ))}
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
      </Card>

      {viewing && (
        <UserDetailDialog
          user={viewing}
          placement={placementOf(viewing)}
          buildings={fields.building ? buildings : undefined}
          onClose={() => setViewing(null)}
          onSave={({ isActive, newPassword, buildingIds }) => {
            const assigned = buildingIds
              ? buildings.filter((building) => buildingIds.includes(building.id))
              : undefined;
            const updatedName =
              assigned && viewing.role === "admin_gedung" ? placeAccountName("admin_gedung", assigned) : viewing.name;
            // TODO: PATCH status/buildings and PUT new password through the orval client; password never enters state.
            setUsers(
              users.map((user) =>
                user.id === viewing.id
                  ? {
                      ...user,
                      isActive,
                      ...(buildingIds ? { buildingIds, name: updatedName } : {}),
                    }
                  : user,
              ),
            );
            const changes = [
              isActive !== viewing.isActive && `sekarang ${isActive ? "aktif" : "tidak aktif"}`,
              buildingIds && `hak akses diperbarui ke ${assigned?.map((b) => b.name).join(", ")}`,
              newPassword && "memakai kata sandi baru",
            ].filter(Boolean);
            setNotice(`Akun ${updatedName} ${changes.join(" dan ")}.`);
            setViewing(null);
          }}
        />
      )}
      {adding && (
        <AddUserDialog
          role={role}
          existing={users}
          fakultasOptions={fakultasOptions}
          buildings={buildings}
          onClose={() => setAdding(false)}
          onAdd={(values) => {
            const user = toManagedUser(values, role, `${role}-new-${Date.now().toString(36)}`, buildings);
            // TODO: POST the account (with its password) through the orval client; the password never enters state.
            setUsers([user, ...users]);
            setQuery("");
            setFilter(DEFAULT_FILTER);
            paging.setPage(1);
            setNotice(`Akun ${user.name} ditambahkan. Pemilik akun bisa masuk dengan ${user.email} dan kata sandi yang Anda buat.`);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
