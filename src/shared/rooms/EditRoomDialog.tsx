"use client";

import { useState } from "react";
import { Field, INPUT_CLASS, SelectInput } from "@/components/form/Field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Building, Room, RoomManagedBy, RoomType } from "@/types/room";
import { isUniversityLockedBuilding, managedByLabel, ROOM_TYPE_LABEL, roomManagedBy } from "./room-labels";
import { RoomStatusField } from "./RoomFormFields";

export interface EditRoomDialogProps {
  room: Room;
  buildings: Building[];
  /** Admin universitas only: shows "Dikelola oleh" and lets it be changed (except BIUM-locked Gedung E). */
  canChangeManager: boolean;
  /** Codes of the other rooms, to reject duplicates before the API does. */
  takenCodes: string[];
  onClose: () => void;
  onSave: (room: Room) => void;
}

/** Mounted only while open, so the form always starts from the selected room. */
export function EditRoomDialog({ room, buildings, canChangeManager, takenCodes, onClose, onSave }: EditRoomDialogProps) {
  const [draft, setDraft] = useState(room);
  const [error, setError] = useState<string>();

  const draftBuilding = buildings.find((building) => building.id === draft.buildingId);
  const lockedToUniversity = isUniversityLockedBuilding(draftBuilding);
  const managedBy = roomManagedBy(draft, draftBuilding);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const code = draft.code.trim();
    if (!code) return setError("Nama ruangan wajib diisi.");
    if (takenCodes.includes(code)) return setError(`Ruangan ${code} sudah ada.`);
    // TODO: PATCH the room through the orval client and map 422 errors with lib/api/form-errors.
    onSave({ ...draft, code, ...(lockedToUniversity ? { managedBy: "universitas" } : {}) });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit Ruangan"
      footer={
        <>
          <Button variant="danger-outline" onClick={onClose}>
            Kembali
          </Button>
          <Button type="submit" form="edit-room-form" variant="primary-outline">
            Simpan
          </Button>
        </>
      }
    >
      <form id="edit-room-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
        <Field label="Nama Ruangan" htmlFor="room-code" error={error}>
          <input
            id="room-code"
            value={draft.code}
            onChange={(event) => {
              setDraft({ ...draft, code: event.target.value });
              setError(undefined);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "room-code-error" : undefined}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label="Tipe Ruangan" htmlFor="room-type">
          <SelectInput id="room-type" value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as RoomType })}>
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
            <p className="flex min-h-11 items-center rounded-md bg-page px-3 text-sm break-words">{draftBuilding?.name ?? "-"}</p>
          </div>
          <Field label="Lantai" htmlFor="room-floor">
            <SelectInput id="room-floor" value={draft.floor} onChange={(event) => setDraft({ ...draft, floor: Number(event.target.value) })}>
              {draftBuilding?.floors.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <p className="-mt-2 text-[11px] text-muted">Gedung tidak bisa diubah.</p>
        {canChangeManager &&
          (lockedToUniversity ? (
            <div className="flex flex-col gap-1 rounded-md border border-border bg-page p-3">
              <p className="text-xs font-medium text-primary">Dikelola oleh</p>
              <p className="text-sm font-medium">{managedByLabel("universitas", draftBuilding?.name ?? "", true)}</p>
              <p className="text-[11px] text-muted">
                Seluruh ruangan di {draftBuilding?.name ?? "gedung ini"} dikunci untuk dikelola oleh Admin Universitas (BIUM).
              </p>
            </div>
          ) : (
            <Field label="Dikelola oleh" htmlFor="room-manager">
              <SelectInput
                id="room-manager"
                value={managedBy}
                onChange={(event) => setDraft({ ...draft, managedBy: event.target.value as RoomManagedBy })}
              >
                <option value="gedung">{managedByLabel("gedung", draftBuilding?.name ?? "gedung")}</option>
                <option value="universitas">{managedByLabel("universitas", "")}</option>
              </SelectInput>
            </Field>
          ))}
        <RoomStatusField isActive={draft.isActive} onChange={(isActive) => setDraft({ ...draft, isActive })} />
      </form>
    </Modal>
  );
}
