export interface RoomGridLegendItem {
  label: string;
  className: string;
}

export interface RoomGridLegendProps {
  items: readonly RoomGridLegendItem[];
  hint?: string;
  ariaLabel?: string;
  className?: string;
}

/** Color key row with optional right-aligned usage hint above room availability timelines and SKS matrices. */
export function RoomGridLegend({
  items,
  hint,
  ariaLabel = "Keterangan warna",
  className = "gap-x-4 gap-y-1 px-4",
}: RoomGridLegendProps) {
  return (
    <div className={`flex flex-wrap items-center justify-between ${className}`}>
      <ul aria-label={ariaLabel} className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-sm border ${item.className}`} />
            {item.label}
          </li>
        ))}
      </ul>
      {hint && <p className="text-[11px] text-muted">{hint}</p>}
    </div>
  );
}
