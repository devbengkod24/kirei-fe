"use client";

const STATUS_OPTIONS = [
  { value: true, label: "Aktif", icon: "✓" },
  { value: false, label: "Tidak Aktif", icon: "×" },
];

export interface RoomStatusFieldProps {
  isActive: boolean;
  onChange: (isActive: boolean) => void;
}

/** Aktif / Tidak Aktif toggle for a room. */
export function RoomStatusField({ isActive, onChange }: RoomStatusFieldProps) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-xs text-primary">Status</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-border p-1">
        {STATUS_OPTIONS.map((option) => {
          const checked = isActive === option.value;
          return (
            <label
              key={option.label}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-focus ${
                checked
                  ? option.value
                    ? "border-success text-success"
                    : "border-danger text-danger"
                  : "border-transparent text-muted hover:bg-page"
              }`}
            >
              <input
                type="radio"
                name="room-status"
                className="sr-only"
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span aria-hidden="true">{option.icon}</span>
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
