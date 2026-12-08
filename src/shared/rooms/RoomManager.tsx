"use client";

import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { INPUT_CLASS, SelectInput } from "@/components/form/Field";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterPopoverButton, TOOLBAR_BUTTON_CLASS } from "@/components/ui/FilterPopoverButton";
import { MaskIcon } from "@/components/ui/MaskIcon";
import { Pagination } from "@/components/ui/Pagination";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { Toast } from "@/components/ui/Toast";
import { useLiveState } from "@/hooks/useLiveData";
import { usePagination } from "@/hooks/usePagination";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import { useStoredBuildings } from "@/shared/live-data/useLiveFacilities";
import type { Building, Room, RoomManagedBy } from "@/types/room";
import { AddRoomDialog } from "./AddRoomDialog";
import { EditRoomDialog } from "./EditRoomDialog";
import { managedByLabel, ROOM_TYPE_LABEL, roomManagedBy, roomTitle } from "./room-labels";
import {
  applyRoomEdits,
  editManyRooms,
  ROOM_ADDITIONS_NAME,
  ROOM_EDITS_NAME,
  roomAdditionsSchema,
  roomEditsSchema,
} from "./roomEdits";
import { isDefaultRoomFilter, RoomFilterForm } from "./RoomFilterForm";
import { filterRooms, filtersShowing, type RoomFilters } from "./roomFilters";

const NO_EDITS: Record<string, Room> = {};
const NO_ADDITIONS: Room[] = [];
const PAGE_SIZE = 10;
/** How long a just-saved row stays highlighted. */
const HIGHLIGHT_MS = 2500;

const TH = `${TABLE_HEAD_CELL} text-left`;
const TD = TABLE_CELL;
const CHECKBOX = "size-4 cursor-pointer accent-primary";

export interface RoomManagerProps {
  buildings: Building[];
  rooms: Room[];
  /** Admin universitas: see who manages each room and change it, one room or many at once. */
  canChangeManager: boolean;
  /** Show "Tambah Ruangan" in the toolbar and in the empty-floor state. */
  canAddRoom: boolean;
}

function StatusBadge({ isActive, size = "md" }: { isActive: boolean; size?: "sm" | "md" }) {
  return (
    <Badge tone={isActive ? "success" : "neutral"} size={size}>
      {isActive ? "Aktif" : "Tidak aktif"}
    </Badge>
  );
}

/** Kelola Ruangan: filter a building's rooms in a table, edit one, or tick several to change their manager. */
export function RoomManager({
  buildings: initialBuildings,
  rooms: initialRooms,
  canChangeManager,
  canAddRoom,
}: RoomManagerProps) {
  const storedBuildings = useStoredBuildings();
  const buildings = useMemo(() => {
    if (!storedBuildings) return initialBuildings;
    const initialIds = new Set(initialBuildings.map((item) => item.id));
    const updated = initialBuildings.map((item) => {
      const live = storedBuildings.find((entry) => entry.id === item.id);
      if (!live) return item;
      return {
        ...item,
        name: live.name,
        fakultasId: live.fakultasId,
        lockedToUniversity: live.lockedToUniversity,
        isActive: live.isActive,
        floors: live.floors.map((floor) => floor.number).sort((a, b) => a - b),
      };
    });
    if (!canChangeManager) return updated;
    const added: Building[] = storedBuildings
      .filter((entry) => isRoomBuilding(entry) && !initialIds.has(entry.id))
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        kind: "gedung",
        fakultasId: entry.fakultasId,
        lockedToUniversity: entry.lockedToUniversity,
        isActive: entry.isActive,
        floors: entry.floors.map((floor) => floor.number).sort((a, b) => a - b),
      }));
    return [...updated, ...added];
  }, [initialBuildings, storedBuildings, canChangeManager]);

  // Saved changes sit on top of the server's rooms; the "empty" data mode keeps them in this browser.
  const [edits, setEdits] = useLiveState(ROOM_EDITS_NAME, roomEditsSchema, NO_EDITS);
  const [additions, setAdditions] = useLiveState(ROOM_ADDITIONS_NAME, roomAdditionsSchema, NO_ADDITIONS);
  const allRooms = [...initialRooms, ...additions];
  const rooms = applyRoomEdits(allRooms, edits);

  const [filters, setFilters] = useState<RoomFilters>({
    buildingId: buildings[0]?.id ?? "",
    floor: "semua",
    type: "semua",
    status: "semua",
    query: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // The ticked rooms stay ticked while the filters change.
  const [pickedIds, setPickedIds] = useState<ReadonlySet<string>>(new Set());
  const [bulkManagedBy, setBulkManagedBy] = useState<RoomManagedBy | "">("");
  const selectAllRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  const activeBuildingId = buildings.some((item) => item.id === filters.buildingId)
    ? filters.buildingId
    : (buildings[0]?.id ?? "");
  const building = buildings.find((item) => item.id === activeBuildingId);
  const floors = building?.floors ?? [];
  const activeFloor =
    filters.floor === "semua" || floors.includes(filters.floor) ? filters.floor : "semua";
  const activeFilters: RoomFilters = { ...filters, buildingId: activeBuildingId, floor: activeFloor };
  const visible = filterRooms(rooms, activeFilters);
  const paging = usePagination(visible, PAGE_SIZE);
  const buildingOf = (id: string) => buildings.find((item) => item.id === id);
  const editing = rooms.find((room) => room.id === editingId) ?? null;
  const addFloor = activeFloor === "semua" ? floors[0] : activeFloor;
  const canAddHere = canAddRoom && building !== undefined && addFloor !== undefined;
  const narrowed = activeFilters.type !== "semua" || activeFilters.status !== "semua" || activeFilters.query.trim() !== "";

  const lockedBuildingIds = useMemo(
    () => new Set(buildings.filter((item) => item.lockedToUniversity).map((item) => item.id)),
    [buildings],
  );
  const picked = rooms.filter((room) => pickedIds.has(room.id));
  const pickedUnlocked = picked.filter((room) => !lockedBuildingIds.has(room.buildingId));
  const lockedPickedCount = picked.length - pickedUnlocked.length;
  const allPickedLocked = picked.length > 0 && pickedUnlocked.length === 0;
  // Rooms picked from several buildings each go to their own building's admin.
  const pickedBuildingIds = new Set(pickedUnlocked.map((room) => room.buildingId));
  const pickedBuildingAdmin =
    pickedBuildingIds.size === 1
      ? managedByLabel("gedung", buildingOf([...pickedBuildingIds][0])?.name ?? "")
      : "Admin gedung masing-masing ruangan";

  const pageIds = paging.items.map((room) => room.id);
  const pickedOnPage = pageIds.filter((id) => pickedIds.has(id)).length;
  const allOnPagePicked = pageIds.length > 0 && pickedOnPage === pageIds.length;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = pickedOnPage > 0 && !allOnPagePicked;
  }, [pickedOnPage, allOnPagePicked]);

  useEffect(() => {
    if (!highlightId) return;
    const timer = setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightId]);

  const updateFilters = (change: Partial<RoomFilters>) => {
    setFilters({ ...activeFilters, ...change });
    paging.setPage(1);
  };

  const togglePicked = (id: string) =>
    setPickedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const togglePage = () =>
    setPickedIds((current) => {
      const next = new Set(current);
      for (const id of pageIds) {
        if (allOnPagePicked) next.delete(id);
        else next.add(id);
      }
      return next;
    });

  const clearPicked = () => {
    setPickedIds(new Set());
    setBulkManagedBy("");
  };

  const changePickedManager = () => {
    if (!bulkManagedBy || picked.length === 0) return;
    if (bulkManagedBy === "gedung" && allPickedLocked) {
      setNotice("Seluruh ruangan yang dipilih dikunci ke Admin Universitas (BIUM) sehingga tidak bisa dialihkan.");
      return;
    }
    // TODO: PATCH the rooms' manager through the orval client.
    setEdits(editManyRooms(allRooms, edits, pickedIds, { managedBy: bulkManagedBy }, lockedBuildingIds));
    const label = bulkManagedBy === "gedung" ? pickedBuildingAdmin : managedByLabel("universitas", "");
    const eligibleCount = bulkManagedBy === "gedung" ? pickedUnlocked.length : picked.length;
    const skippedNote =
      bulkManagedBy === "gedung" && lockedPickedCount > 0
        ? ` ${lockedPickedCount} ruangan gedung BIUM tetap dikunci.`
        : "";
    setNotice(`${eligibleCount} ruangan sekarang dikelola ${label}.${skippedNote}`);
  };

  /** After a save: show the room by clearing the filters that hide it, go to its page, and highlight it. */
  const reveal = (saved: Room, nextRooms: Room[]) => {
    const nextFilters = filtersShowing(saved, activeFilters);
    setFilters(nextFilters);
    const index = filterRooms(nextRooms, nextFilters).findIndex((room) => room.id === saved.id);
    paging.setPage(Math.floor(Math.max(index, 0) / paging.pageSize) + 1);
    setHighlightId(saved.id);
  };

  const managerText = (room: Room) => {
    const roomBuilding = buildingOf(room.buildingId);
    return managedByLabel(
      roomManagedBy(room, roomBuilding),
      roomBuilding?.name ?? "gedung",
      Boolean(roomBuilding?.lockedToUniversity),
    );
  };

  const editButton = (room: Room) => (
    <button
      type="button"
      onClick={() => setEditingId(room.id)}
      aria-label={`Edit ${room.code}`}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
    >
      <MaskIcon src="/icons/admin/edit-room.svg" size={14} />
      Edit
    </button>
  );

  const pickBox = (room: Room) => (
    <input
      type="checkbox"
      checked={pickedIds.has(room.id)}
      onChange={() => togglePicked(room.id)}
      aria-label={`Pilih ${room.code}`}
      className={CHECKBOX}
    />
  );

  const rowTone = (room: Room) =>
    `${room.id === highlightId ? "bg-primary-soft" : ""} ${room.isActive ? "" : "text-muted"} transition-colors`;

  if (buildings.length === 0) {
    return (
      <Card className="px-6 py-12 text-center text-sm text-muted">
        Tidak ada gedung ruang kelas pada cakupan akun ini. Untuk mengelola reservasi GOR atau fasilitas lainnya, gunakan menu Dashboard, Reservasi Internal, atau Kelola Reservasi.
      </Card>
    );
  }

  const emptyState = () => {
    if (floors.length === 0) {
      return `${building?.name ?? "Gedung ini"} belum memiliki lantai. Atur jumlah lantai di Kelola Gedung terlebih dahulu.`;
    }
    if (narrowed) return "Tidak ada ruangan yang cocok dengan filter.";
    return activeFloor === "semua"
      ? `Belum ada ruangan di ${building?.name}.`
      : `Belum ada ruangan di ${building?.name} lantai ${activeFloor}.`;
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Toast message={notice} onDismiss={() => setNotice("")} />

      <Card as="section" aria-labelledby="rooms-title" className="flex flex-1 flex-col gap-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="rooms-title" className="text-base font-semibold tracking-[0.05em]">
            Kelola Ruangan
          </h2>
          {/* Mobile first: the search takes its own row; Filter stays last so its popover opens inside the card's right edge. */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
            <label htmlFor={searchId} className="sr-only">
              Cari kode ruangan
            </label>
            <input
              id={searchId}
              type="search"
              value={filters.query}
              onChange={(event) => updateFilters({ query: event.target.value })}
              placeholder="Cari kode ruangan"
              className={`${INPUT_CLASS} w-full sm:w-56`}
            />
            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
              {canAddHere && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className={`${TOOLBAR_BUTTON_CLASS} flex-1 justify-center whitespace-nowrap sm:flex-none`}
                >
                  <Image src="/icons/admin/plus.svg" alt="" width={14} height={14} />
                  Tambah Ruangan
                </button>
              )}
              <FilterPopoverButton
                open={filterOpen}
                onOpenChange={setFilterOpen}
                label="Filter ruangan"
                active={!isDefaultRoomFilter(activeFilters, buildings)}
              >
                <RoomFilterForm
                  value={activeFilters}
                  buildings={buildings}
                  onApply={(next) => {
                    updateFilters(next);
                    setFilterOpen(false);
                  }}
                />
              </FilterPopoverButton>
            </div>
          </div>
        </div>

        {canChangeManager && building?.lockedToUniversity && (
          <p className="-mt-3 text-xs text-muted">
            Seluruh ruangan di {building.name} dikelola oleh Admin Universitas (BIUM).
          </p>
        )}

        {canChangeManager && picked.length > 0 && (
          <section
            aria-label="Ganti pengelola ruangan terpilih"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-primary-soft px-4 py-2"
          >
            <p className="text-sm font-semibold text-primary">{picked.length} ruangan dipilih</p>
            <div className="flex items-center gap-2">
              <label htmlFor="bulk-manager" className="text-xs">
                Pengelola baru
              </label>
              <SelectInput
                id="bulk-manager"
                value={bulkManagedBy}
                onChange={(event) => setBulkManagedBy(event.target.value as RoomManagedBy)}
                className="min-h-11 w-auto bg-surface"
              >
                <option value="" disabled>
                  Pilih pengelola
                </option>
                <option value="gedung" disabled={allPickedLocked}>
                  {pickedBuildingIds.size === 0 ? "Admin gedung" : pickedBuildingAdmin}
                </option>
                <option value="universitas">{managedByLabel("universitas", "")}</option>
              </SelectInput>
            </div>
            <Button
              variant="primary"
              disabled={!bulkManagedBy || (bulkManagedBy === "gedung" && allPickedLocked)}
              onClick={changePickedManager}
            >
              Ganti pengelola
            </Button>
            <Button variant="outline" onClick={clearPicked}>
              Batal
            </Button>
            {lockedPickedCount > 0 && (
              <p className="w-full text-[11px] text-muted">
                Ruangan di gedung BIUM (seperti Gedung E) dikunci dan tetap dikelola Admin Universitas.
              </p>
            )}
          </section>
        )}

        {visible.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
            <p className="text-sm text-muted">{emptyState()}</p>
            {canAddHere && !narrowed && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                + Tambah Ruangan{activeFloor === "semua" ? "" : ` di Lantai ${activeFloor}`}
              </Button>
            )}
          </div>
        ) : (
          <>
            <table className={`hidden ${TABLE} text-left lg:table`}>
              <caption className="sr-only">Daftar ruangan {building?.name}</caption>
              <thead>
                <tr className={TABLE_ROW}>
                  {canChangeManager && (
                    <th scope="col" className={`${TH} w-10`}>
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        checked={allOnPagePicked}
                        onChange={togglePage}
                        aria-label="Pilih semua ruangan di halaman ini"
                        className={CHECKBOX}
                      />
                    </th>
                  )}
                  <th scope="col" className={TH}>Kode</th>
                  {buildings.length > 1 && <th scope="col" className={TH}>Gedung</th>}
                  <th scope="col" className={TH}>Tipe</th>
                  <th scope="col" className={TH}>Lantai</th>
                  {canChangeManager && <th scope="col" className={TH}>Pengelola</th>}
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-center`}>Status</th>
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-center`}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paging.items.map((room) => (
                  <tr key={room.id} className={`${TABLE_ROW} ${rowTone(room)}`}>
                    {canChangeManager && <td className={TD}>{pickBox(room)}</td>}
                    <th scope="row" className={`${TD} text-left font-medium`}>
                      {room.code}
                    </th>
                    {buildings.length > 1 && <td className={TD}>{buildingOf(room.buildingId)?.name}</td>}
                    <td className={TD}>{ROOM_TYPE_LABEL[room.type]}</td>
                    <td className={TD}>{room.floor}</td>
                    {canChangeManager && <td className={TD}>{managerText(room)}</td>}
                    <td className={`${TD} text-center`}>
                      <StatusBadge isActive={room.isActive} />
                    </td>
                    <td className={`${TD} text-center`}>{editButton(room)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-col lg:hidden">
              {paging.items.map((room) => (
                <li key={room.id} className={`border-b border-border py-3 first:pt-0 ${rowTone(room)}`}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {canChangeManager && pickBox(room)}
                      <span className="text-sm font-medium">{room.code}</span>
                    </div>
                    <StatusBadge isActive={room.isActive} size="sm" />
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                      {buildings.length > 1 && (
                        <>
                          <dt className="text-primary">Gedung</dt>
                          <dd>{buildingOf(room.buildingId)?.name}</dd>
                        </>
                      )}
                      <dt className="text-primary">Tipe</dt>
                      <dd>{ROOM_TYPE_LABEL[room.type]}</dd>
                      <dt className="text-primary">Lantai</dt>
                      <dd>{room.floor}</dd>
                      {canChangeManager && (
                        <>
                          <dt className="text-primary">Pengelola</dt>
                          <dd className="break-words">{managerText(room)}</dd>
                        </>
                      )}
                    </dl>
                    {editButton(room)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-auto">
              <Pagination
                page={paging.page}
                pageCount={paging.pageCount}
                pageSize={paging.pageSize}
                onPageChange={paging.setPage}
                onPageSizeChange={paging.setPageSize}
              />
            </div>
          </>
        )}
      </Card>

      {adding && building && addFloor !== undefined && (
        <AddRoomDialog
          building={building}
          initialFloor={addFloor}
          canChangeManager={canChangeManager}
          takenCodes={rooms.map((room) => room.code)}
          onClose={() => setAdding(false)}
          onSave={(saved) => {
            const nextAdditions = [...additions, saved];
            setAdditions(nextAdditions);
            setAdding(false);
            reveal(saved, applyRoomEdits([...initialRooms, ...nextAdditions], edits));
            setNotice(`${roomTitle(saved)} ditambahkan.`);
          }}
        />
      )}

      {editing && (
        <EditRoomDialog
          room={editing}
          buildings={buildings}
          canChangeManager={canChangeManager}
          takenCodes={rooms.filter((room) => room.id !== editing.id).map((room) => room.code)}
          onClose={() => setEditingId(null)}
          onSave={(saved) => {
            const nextEdits = { ...edits, [saved.id]: saved };
            setEdits(nextEdits);
            setEditingId(null);
            reveal(saved, applyRoomEdits(allRooms, nextEdits));
            setNotice(`${roomTitle(saved)} disimpan.`);
          }}
        />
      )}
    </div>
  );
}
