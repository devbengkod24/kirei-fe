"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Field, SelectInput } from "@/components/form/Field";
import {
  FILTER_SELECT_CLASS,
  FilterField,
} from "@/components/form/FilterField";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toast } from "@/components/ui/Toast";
import { useLiveState } from "@/hooks/useLiveData";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import { useStoredBuildings } from "@/shared/live-data/useLiveFacilities";
import type { Building, Room, RoomManagedBy, RoomType } from "@/types/room";
import { AddRoomDialog } from "./AddRoomDialog";
import { EditRoomDialog } from "./EditRoomDialog";
import {
  isUniversityLockedBuilding,
  managedByLabel,
  ROOM_TYPE_LABEL,
  roomManagedBy,
  roomTitle,
} from "./room-labels";
import {
  applyRoomEdits,
  editManyRooms,
  ROOM_ADDITIONS_NAME,
  ROOM_EDITS_NAME,
  roomAdditionsSchema,
  roomEditsSchema,
} from "./roomEdits";

const NO_EDITS: Record<string, Room> = {};
const NO_ADDITIONS: Room[] = [];

export interface RoomManagerProps {
  buildings: Building[];
  rooms: Room[];
  /** Admin universitas: choose between the building's admin and admin universitas, one room or many at once. */
  canChangeManager: boolean;
  /** Show "Tambah Ruangan" toolbar and empty-floor room creation CTA. */
  canAddRoom: boolean;
}

/** Kelola Ruangan: pick a building floor, then edit one room, or switch to Pilih banyak to change several at once. */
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
  const [edits, setEdits] = useLiveState(
    ROOM_EDITS_NAME,
    roomEditsSchema,
    NO_EDITS,
  );
  const [additions, setAdditions] = useLiveState(
    ROOM_ADDITIONS_NAME,
    roomAdditionsSchema,
    NO_ADDITIONS,
  );
  const allRooms = [...initialRooms, ...additions];
  const rooms = applyRoomEdits(allRooms, edits);
  const [type, setType] = useState<RoomType | "semua">("semua");
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? "");
  const [floor, setFloor] = useState(buildings[0]?.floors[0] ?? 0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  // Pilih banyak: the chosen rooms stay chosen while the filters change.
  const [picking, setPicking] = useState(false);
  const [pickedIds, setPickedIds] = useState<ReadonlySet<string>>(new Set());
  const [bulkManagedBy, setBulkManagedBy] = useState<RoomManagedBy | "">("");

  const activeBuildingId = buildings.some((item) => item.id === buildingId) ? buildingId : (buildings[0]?.id ?? "");
  const building = buildings.find((item) => item.id === activeBuildingId);
  const activeFloor = building && building.floors.includes(floor) ? floor : (building?.floors[0] ?? 0);
  const buildingName = (id: string) =>
    buildings.find((item) => item.id === id)?.name ?? "";
  const visible = rooms.filter(
    (room) =>
      room.buildingId === activeBuildingId &&
      room.floor === activeFloor &&
      (type === "semua" || room.type === type),
  );
  const selected =
    visible.find((room) => room.id === selectedId) ?? visible[0] ?? null;
  const selectedLocked = isUniversityLockedBuilding(building);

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
      ? managedByLabel("gedung", buildingName([...pickedBuildingIds][0]))
      : "Admin gedung masing-masing ruangan";

  const togglePicked = (id: string) =>
    setPickedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const stopPicking = () => {
    setPicking(false);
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
    setEdits(
      editManyRooms(allRooms, edits, pickedIds, { managedBy: bulkManagedBy }, lockedBuildingIds),
    );
    const label =
      bulkManagedBy === "gedung"
        ? pickedBuildingAdmin
        : managedByLabel("universitas", "");
    const eligibleCount = bulkManagedBy === "gedung" ? pickedUnlocked.length : picked.length;
    const skippedNote =
      bulkManagedBy === "gedung" && lockedPickedCount > 0
        ? ` ${lockedPickedCount} ruangan gedung BIUM tetap dikunci.`
        : "";
    setNotice(`${eligibleCount} ruangan sekarang dikelola ${label}.${skippedNote}`);
  };

  if (buildings.length === 0) {
    return (
      <Card className="px-6 py-12 text-center text-sm text-muted">
        Tidak ada gedung ruang kelas pada cakupan akun ini. Untuk mengelola reservasi GOR atau fasilitas lainnya, gunakan menu Dashboard, Reservasi Internal, atau Kelola Reservasi.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <FilterField label="Tipe" htmlFor="room-filter-type">
          <SelectInput
            id="room-filter-type"
            value={type}
            onChange={(event) =>
              setType(event.target.value as RoomType | "semua")
            }
            className={FILTER_SELECT_CLASS}
          >
            <option value="semua">Semua tipe</option>
            {Object.entries(ROOM_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectInput>
        </FilterField>
        <FilterField label="Lokasi :" htmlFor="room-filter-building">
          <SelectInput
            id="room-filter-building"
            value={activeBuildingId}
            onChange={(event) => {
              const next = buildings.find(
                (item) => item.id === event.target.value,
              );
              setBuildingId(event.target.value);
              setFloor(next?.floors[0] ?? 0);
            }}
            className={FILTER_SELECT_CLASS}
          >
            {buildings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectInput>
        </FilterField>
        <FilterField label="Lantai" htmlFor="room-filter-floor">
          <SelectInput
            id="room-filter-floor"
            value={activeFloor}
            disabled={!building || building.floors.length === 0}
            onChange={(event) => setFloor(Number(event.target.value))}
            className={FILTER_SELECT_CLASS}
          >
            {building?.floors.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectInput>
        </FilterField>
        {(canAddRoom || canChangeManager) && (
          <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
            {canAddRoom && !picking && building && activeFloor > 0 && (
              <Button
                variant="primary"
                onClick={() => setAdding(true)}
                className="flex-1 sm:flex-none"
              >
                Tambah Ruangan
              </Button>
            )}
            {canChangeManager && (
              <Button
                variant={picking ? "primary" : "primary-outline"}
                aria-pressed={picking}
                onClick={() => (picking ? stopPicking() : setPicking(true))}
                className="flex-1 sm:flex-none"
              >
                {picking ? "Selesai memilih" : "Pilih banyak"}
              </Button>
            )}
          </div>
        )}
      </Card>

      <Toast message={notice} onDismiss={() => setNotice("")} />

      <div className="grid gap-4 lg:grid-cols-[1fr_auto_363px]">
        <Card
          as="section"
          aria-label="Daftar ruangan"
          className="flex flex-col gap-3 p-4"
        >
          {picking && (
            <p className="text-xs text-muted">
              Klik ruangan untuk memilih atau membatalkannya.
            </p>
          )}
          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <p className="text-sm text-muted">
                {activeFloor > 0
                  ? `Tidak ada ruangan ${type === "semua" ? "" : ROOM_TYPE_LABEL[type].toLowerCase() + " "}di ${building?.name} lantai ${activeFloor}.`
                  : `${building?.name ?? "Gedung ini"} belum memiliki lantai. Atur jumlah lantai di Kelola Gedung terlebih dahulu.`}
              </p>
              {canAddRoom && !picking && building && activeFloor > 0 && (
                <Button variant="primary" onClick={() => setAdding(true)}>
                  + Tambah Ruangan di Lantai {activeFloor}
                </Button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((room) => {
                const active = picking
                  ? pickedIds.has(room.id)
                  : room.id === selected?.id;
                const managedByUniv = canChangeManager && roomManagedBy(room, building) === "universitas";
                return (
                  <li key={room.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        picking ? togglePicked(room.id) : setSelectedId(room.id)
                      }
                      className={`flex min-h-[100px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border p-1.5 text-xs transition-colors ${
                        active
                          ? "border-primary bg-primary text-on-primary"
                          : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-primary-soft"
                      }`}
                    >
                      {picking && (
                        <span
                          aria-hidden="true"
                          className={`flex size-5 items-center justify-center rounded border ${active ? "border-on-primary" : "border-border"}`}
                        >
                          {active ? "✓" : ""}
                        </span>
                      )}
                      {roomTitle(room)}
                      {managedByUniv && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            active ? "bg-surface/20 text-on-primary" : "bg-primary-soft text-primary"
                          }`}
                        >
                          {building?.lockedToUniversity ? "BIUM" : "Hak Univ"}
                        </span>
                      )}
                      {!room.isActive && (
                        <span
                          className={active ? "text-on-primary" : "text-muted"}
                        >
                          Tidak aktif
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <span
          aria-hidden="true"
          className="hidden border-l border-border lg:block"
        />

        {picking && canChangeManager ? (
          <Card
            as="section"
            aria-labelledby="picked-title"
            className="flex flex-col gap-3 p-3"
          >
            <h2 id="picked-title" className="text-base font-semibold">
              {picked.length} ruangan dipilih
            </h2>
            {picked.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                Belum ada ruangan yang dipilih.
              </p>
            ) : (
              <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                {picked.map((room) => (
                  <li
                    key={room.id}
                    className="flex items-center justify-between gap-2 rounded-md bg-page px-3 py-2 text-xs"
                  >
                    <span className="min-w-0">
                      <span className="font-medium">{roomTitle(room)}</span>
                      <span className="text-muted">
                        {" "}
                        · {buildingName(room.buildingId)} lantai {room.floor}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePicked(room.id)}
                      aria-label={`Batalkan pilihan ${roomTitle(room)}`}
                      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface hover:text-danger"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <Field label="Pengelola baru" htmlFor="bulk-manager">
                <SelectInput
                  id="bulk-manager"
                  value={bulkManagedBy}
                  onChange={(event) =>
                    setBulkManagedBy(event.target.value as RoomManagedBy)
                  }
                >
                  <option value="" disabled>
                    Pilih pengelola
                  </option>
                  <option value="gedung" disabled={allPickedLocked}>
                    {pickedBuildingIds.size === 0
                      ? "Admin gedung"
                      : pickedBuildingAdmin}
                  </option>
                  <option value="universitas">
                    {managedByLabel("universitas", "")}
                  </option>
                </SelectInput>
              </Field>
              {lockedPickedCount > 0 && (
                <p className="text-[11px] text-muted">
                  Ruangan di gedung BIUM (seperti Gedung E) dikunci dan tetap dikelola Admin Universitas.
                </p>
              )}
              <Button
                variant="primary-outline"
                disabled={picked.length === 0 || !bulkManagedBy || (bulkManagedBy === "gedung" && allPickedLocked)}
                onClick={changePickedManager}
              >
                Ganti pengelola
              </Button>
            </div>
          </Card>
        ) : (
          <Card
            as="section"
            aria-label="Detail ruangan"
            className="flex flex-col gap-3 p-3"
          >
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold">
                    {roomTitle(selected)}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    aria-label={`Edit ${roomTitle(selected)}`}
                    className="flex size-11 cursor-pointer items-center justify-center rounded-md bg-warning-strong hover:bg-warning"
                  >
                    <Image
                      src="/icons/admin/edit-room.svg"
                      alt=""
                      width={18}
                      height={18}
                    />
                  </button>
                </div>
                <dl className="flex flex-col gap-2 py-2 text-xs">
                  <div className="flex gap-1">
                    <dt>Tipe :</dt>
                    <dd>{ROOM_TYPE_LABEL[selected.type]}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="sr-only">Lantai</dt>
                    <dd>Lantai {selected.floor}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="sr-only">Gedung</dt>
                    <dd>{building?.name}</dd>
                  </div>
                  {canChangeManager && (
                    <div className="flex gap-1">
                      <dt className="shrink-0">Dikelola oleh :</dt>
                      <dd className="min-w-0 break-words">
                        {managedByLabel(
                          roomManagedBy(selected, building),
                          building?.name ?? "gedung",
                          selectedLocked,
                        )}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <dt>Status :</dt>
                    <dd
                      className={`rounded-full px-2 ${selected.isActive ? "bg-success-strong text-on-primary" : "bg-neutral-soft text-ink"}`}
                    >
                      {selected.isActive ? "Aktif" : "Tidak Aktif"}
                    </dd>
                  </div>
                </dl>
                {canChangeManager && selectedLocked && (
                  <p className="rounded-md bg-page px-3 py-2 text-[11px] text-muted">
                    Seluruh ruangan di gedung ini dikelola oleh Admin Universitas (BIUM).
                  </p>
                )}
              </>
            ) : (
              <p className="py-16 text-center text-sm text-muted">
                Pilih ruangan untuk melihat detailnya.
              </p>
            )}
          </Card>
        )}
      </div>

      {adding && building && activeFloor > 0 && (
        <AddRoomDialog
          building={building}
          initialFloor={activeFloor}
          canChangeManager={canChangeManager}
          takenCodes={rooms.map((room) => room.code)}
          onClose={() => setAdding(false)}
          onSave={(saved) => {
            setAdditions([...additions, saved]);
            setAdding(false);
            setType("semua");
            setFloor(saved.floor);
            setSelectedId(saved.id);
            setNotice(`${roomTitle(saved)} ditambahkan.`);
          }}
        />
      )}

      {editing && selected && (
        <EditRoomDialog
          room={selected}
          buildings={buildings}
          canChangeManager={canChangeManager}
          takenCodes={rooms
            .filter((room) => room.id !== selected.id)
            .map((room) => room.code)}
          onClose={() => setEditing(false)}
          onSave={(saved) => {
            setEdits({ ...edits, [saved.id]: saved });
            // a new type would hide the room behind the type filter
            if (type !== "semua" && saved.type !== type) setType("semua");
            // follow the room to its new floor
            setFloor(saved.floor);
            setSelectedId(saved.id);
            setEditing(false);
            setNotice(`${roomTitle(saved)} disimpan.`);
          }}
        />
      )}
    </div>
  );
}
