import { MaskIcon } from "@/components/ui/MaskIcon";

/**
 * The hue of one metric. It only colors the small icon chip: the tile itself is a white card like the
 * others, and its figures and labels are ink and muted text, so they stay readable whatever the hue.
 */
export const STAT_TONES = {
  accent: "bg-stat-accent/10 text-stat-accent",
  teal: "bg-stat-teal-soft text-stat-teal",
  orange: "bg-warning-soft text-warning",
} as const;

/** White, thin-bordered, like every other dashboard card. */
export const STAT_CARD = "rounded-md border border-border bg-surface p-3";

export function StatIcon({ src, tone }: { src: string; tone: keyof typeof STAT_TONES }) {
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-md ${STAT_TONES[tone]}`}>
      <MaskIcon src={src} size={16} />
    </span>
  );
}

export interface StatTileProps {
  label: string;
  value: number;
  iconSrc: string;
  tone: keyof typeof STAT_TONES;
}

export function StatTile({ label, value, iconSrc, tone }: StatTileProps) {
  return (
    <dl className={`flex flex-col gap-3 ${STAT_CARD}`}>
      <dt className="flex items-center gap-2 text-sm font-medium text-ink">
        <StatIcon src={iconSrc} tone={tone} />
        {label}
      </dt>
      <dd className="text-[32px] leading-none font-semibold text-ink">{value}</dd>
    </dl>
  );
}
