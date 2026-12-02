"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Field, INPUT_CLASS, SelectInput } from "@/components/form/Field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { buildingKindOf } from "@/shared/facilities/buildingKind";
import type { Building, BuildingKind } from "@/types/facility";
import type { Fakultas } from "@/types/fakultas";
import { createBuildingSchema, formatFloorNumbers, type BuildingInput, type BuildingValues } from "./buildingSchema";

export interface BuildingDialogProps {
  /** Building/GOR being edited, or null when creating a new one. */
  building: Building | null;
  existing: Building[];
  fakultasOptions: Fakultas[];
  onClose: () => void;
  onSave: (values: BuildingValues) => void;
}

const KIND_OPTIONS: { value: BuildingKind; label: string; hint: string }[] = [
  { value: "gedung", label: "Gedung", hint: "Memiliki lantai & ruangan kelas/meeting/lab" },
  { value: "gor", label: "GOR", hint: "Gelanggang olahraga, jadwal slot per jam" },
];

function toInput(building: Building | null): BuildingInput {
  if (!building) {
    return {
      name: "",
      kind: "gedung",
      fakultasId: "",
      floorsInput: "1, 2, 3",
      lockedToUniversity: false,
      isActive: true,
    };
  }
  const kind = buildingKindOf(building);
  return {
    name: building.name,
    kind,
    fakultasId: building.fakultasId ?? "",
    floorsInput: kind === "gedung" ? formatFloorNumbers(building.floors) : "",
    lockedToUniversity: Boolean(building.lockedToUniversity),
    isActive: building.isActive ?? true,
  };
}

export function BuildingDialog({ building, existing, fakultasOptions, onClose, onSave }: BuildingDialogProps) {
  const schema = useMemo(() => createBuildingSchema(existing, building?.id ?? null), [existing, building]);
  const form = useForm<BuildingInput, unknown, BuildingValues>({
    resolver: zodResolver(schema),
    defaultValues: toInput(building),
    mode: "onTouched",
  });
  const { errors } = form.formState;
  const [kind, lockedToUniversity] = useWatch({ control: form.control, name: ["kind", "lockedToUniversity"] });
  const editing = building !== null;

  const described = (field: keyof BuildingInput) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `building-${field}-error` } : {};

  return (
    <Modal
      open
      onClose={onClose}
      size="medium"
      title={building ? `Edit ${building.name}` : "Tambah Gedung / GOR"}
      footer={
        <>
          <Button variant="danger-outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="building-form">
            {building ? "Simpan Perubahan" : "Tambah Fasilitas"}
          </Button>
        </>
      }
    >
      {/* TODO: POST or PATCH through the orval client and map 422 errors with lib/api/form-errors. */}
      <form id="building-form" onSubmit={form.handleSubmit(onSave)} noValidate className="flex flex-col gap-3">
        <Controller
          control={form.control}
          name="kind"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-medium">Jenis fasilitas</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {KIND_OPTIONS.map((option) => {
                  const selected = field.value === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`flex min-h-11 flex-col gap-0.5 rounded-md border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-focus ${
                        editing ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                      } ${selected ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-page"}`}
                    >
                      <input
                        type="radio"
                        name="building-kind"
                        value={option.value}
                        checked={selected}
                        disabled={editing}
                        onChange={() => {
                          field.onChange(option.value);
                          if (option.value === "gor") {
                            form.setValue("lockedToUniversity", false);
                            form.setValue("fakultasId", "");
                          }
                        }}
                        className="sr-only"
                      />
                      <span className={`text-sm font-semibold ${selected ? "text-primary" : "text-ink"}`}>{option.label}</span>
                      <span className="text-xs text-muted">{option.hint}</span>
                    </label>
                  );
                })}
              </div>
              {editing && <p className="text-[11px] text-muted">Jenis fasilitas tidak bisa diubah setelah dibuat.</p>}
            </fieldset>
          )}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={kind === "gor" ? "Nama GOR" : "Nama gedung"} htmlFor="building-name" error={errors.name?.message}>
            <input
              id="building-name"
              placeholder={kind === "gor" ? "Contoh: GOR Basket Udinus" : "Contoh: Gedung G"}
              {...form.register("name")}
              {...described("name")}
              className={INPUT_CLASS}
            />
          </Field>

          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <Field label="Status peminjaman" htmlFor="building-isActive">
                <div className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-border bg-surface px-3">
                  <span className={`text-sm font-medium ${field.value ? "text-success" : "text-muted"}`}>
                    {field.value ? "Aktif (dibuka)" : "Nonaktif (ditutup)"}
                  </span>
                  <button
                    id="building-isActive"
                    type="button"
                    role="switch"
                    aria-checked={field.value}
                    onClick={() => field.onChange(!field.value)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      field.value ? "bg-success" : "bg-border"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-5 rounded-full bg-surface shadow-sm transition-transform ${
                        field.value ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </Field>
            )}
          />
        </div>

        {kind === "gedung" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Daftar lantai" htmlFor="building-floorsInput" error={errors.floorsInput?.message}>
                <input
                  id="building-floorsInput"
                  placeholder="Contoh: 1, 2, 3"
                  {...form.register("floorsInput")}
                  {...described("floorsInput")}
                  className={INPUT_CLASS}
                />
              </Field>

              <Field label="Fakultas terkait (opsional)" htmlFor="building-fakultasId">
                <SelectInput
                  id="building-fakultasId"
                  disabled={lockedToUniversity}
                  {...form.register("fakultasId")}
                >
                  <option value="">Umum / Lintas Fakultas</option>
                  {fakultasOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>

            <Controller
              control={form.control}
              name="lockedToUniversity"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-page p-3">
                  <div className="flex flex-col gap-0.5">
                    <label htmlFor="building-locked" className="text-sm font-medium">
                      Dikunci ke Admin Universitas (BIUM)
                    </label>
                    <p className="text-xs text-muted">
                      Aktifkan bila seluruh ruangan di gedung ini (seperti Gedung E) dikelola langsung oleh Admin Universitas.
                    </p>
                  </div>
                  <button
                    id="building-locked"
                    type="button"
                    role="switch"
                    aria-checked={field.value}
                    onClick={() => {
                      const next = !field.value;
                      field.onChange(next);
                      if (next) form.setValue("fakultasId", "");
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      field.value ? "bg-primary" : "bg-border"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-5 rounded-full bg-surface shadow-sm transition-transform ${
                        field.value ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              )}
            />
          </>
        ) : (
          <p className="rounded-md border border-border bg-page p-3 text-xs text-muted">
            GOR baru mengikuti pola pengelolaan gedung dan dapat langsung ditugaskan ke akun Admin Gedung khusus GOR di menu Kelola Pengguna.
          </p>
        )}
      </form>
    </Modal>
  );
}
