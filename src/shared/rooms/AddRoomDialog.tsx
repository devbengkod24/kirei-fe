"use client";

import { useState } from "react";
import { Field, INPUT_CLASS, SelectInput } from "@/components/form/Field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Building, Room, RoomManagedBy, RoomType } from "@/types/room";
import { isUniversityLockedBuilding, managedByLabel, ROOM_TYPE_LABEL, roomManagedBy } from "./room-labels";
import { RoomStatusField } from "./RoomFormFields";

export interface AddRoomDialogProps {
  /** The building picked in the Lokasi filter; the new room goes there. */
  building: Building;
  /** Floor picked in the filter, used as the starting value. */
  initialFloor: number;
  /** Admin universitas only: allows picking "Dikelola oleh" for new rooms (locked for BIUM buildings). */
  canChangeManager?: boolean;
  /** Codes of every room, to reject duplicates before the API does. */
  takenCodes: string[];
  onClose: () => void;
  onSave: (room: Room) => void;
}

interface Errors {
  code?: string;
  type?: string;
}

/** Tambah Ruangan per lantai. Mounted only while open, so the form starts empty each time. */
export function AddRoomDialog({
  building,
  initialFloor,
  canChangeManager = false,
  takenCodes,
  onClose,
  onSave,
}: AddRoomDialogProps) {
  const lockedToUniversity = isUniversityLockedBuilding(building);
  const [code, setCode] = useState("");
  const [type, setType] = useState<RoomType | "">("");
  const [floor, setFloor] = useState(() =>
    building.floors.includes(initialFloor) ? initialFloor : (building.floors[0] ?? 1),
  );
  const [managedBy, setManagedBy] = useState<RoomManagedBy>(() =>
    roomManagedBy({ managedBy: undefined }, building),
  );
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    const next: Errors = {};
    if (!trimmed) next.code = "Nama ruangan wajib diisi.";
    else if (takenCodes.includes(trimmed)) next.code = `Ruangan ${trimmed} sudah ada.`;
    if (!type) next.type = "Pilih tipe ruangan.";
    if (next.code || next.type || !type) return setErrors(next);
    // TODO: POST the room through the orval client; map 422 with lib/api/form-errors.
    // TODO: align RoomType with the API (kelas, lab, meeting, auditorium, gor).
    onSave({
      id: crypto.randomUUID(),
      code: trimmed,
      type,
      buildingId: building.id,
      floor,
      isActive,
      plan: null,
      ...(canChangeManager || lockedToUniversity
        ? { managedBy: lockedToUniversity ? "universitas" : managedBy }
        : {}),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Tambah Ruangan"
      footer={
        <>
          <Button variant="danger-outline" onClick={onClose}>
            Kembali
          </Button>
          <Button type="submit" form="add-room-form" variant="primary-outline">
            Simpan
          </Button>
        </>
      }
    >
      <form id="add-room-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
        <Field label="Nama Ruangan" htmlFor="new-room-code" error={errors.code}>
          <input
            id="new-room-code"
            value={code}
            placeholder="mis. H.5.13"
            onChange={(event) => {
              setCode(event.target.value);
              setErrors({ ...errors, code: undefined });
            }}
            aria-invalid={errors.code ? true : undefined}
            aria-describedby={errors.code ? "new-room-code-error" : undefined}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label="Tipe Ruangan" htmlFor="new-room-type" error={errors.type}>
          <SelectInput
            id="new-room-type"
            value={type}
            onChange={(event) => {
              setType(event.target.value as RoomType);
              setErrors({ ...errors, type: undefined });
            }}
            aria-invalid={errors.type ? true : undefined}
            aria-describedby={errors.type ? "new-room-type-error" : undefined}
          >
            <option value="" disabled>
              Pilih tipe ruangan
            </option>
            {Object.entries(ROOM_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs text-primary">Gedung</p>
            <p className="flex min-h-11 items-center rounded-md bg-page px-3 text-sm break-words">{building.name}</p>
          </div>
          <Field label="Lantai" htmlFor="new-room-floor">
            <SelectInput id="new-room-floor" value={floor} onChange={(event) => setFloor(Number(event.target.value))}>
              {building.floors.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        {canChangeManager &&
          (lockedToUniversity ? (
            <div className="flex flex-col gap-1 rounded-md border border-border bg-page p-3">
              <p className="text-xs font-medium text-primary">Dikelola oleh</p>
              <p className="text-sm font-medium">{managedByLabel("universitas", building.name, true)}</p>
              <p className="text-[11px] text-muted">
                Seluruh ruangan di {building.name} dikunci untuk dikelola oleh Admin Universitas (BIUM).
              </p>
            </div>
          ) : (
            <Field label="Dikelola oleh" htmlFor="new-room-manager">
              <SelectInput
                id="new-room-manager"
                value={managedBy}
                onChange={(event) => setManagedBy(event.target.value as RoomManagedBy)}
              >
                <option value="gedung">{managedByLabel("gedung", building.name)}</option>
                <option value="universitas">{managedByLabel("universitas", "")}</option>
              </SelectInput>
            </Field>
          ))}
        <RoomStatusField isActive={isActive} onChange={setIsActive} />
      </form>
    </Modal>
  );
}
