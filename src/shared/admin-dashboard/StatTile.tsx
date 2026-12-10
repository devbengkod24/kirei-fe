import { MaskIcon } from "@/components/ui/MaskIcon";

/**
 * The hue of one metric. It only colors the bare icon (no chip behind it): the tile itself is a white
 * soft card like the others, and its figures and labels are ink and muted text, readable whatever the hue.
 */
export const STAT_TONES = {
  accent: "text-primary",
  teal: "text-stat-teal",
  orange: "text-warning",
  violet: "text-stat-violet",
  yellow: "text-stat-yellow",
} as const;

/** White soft card, like every other dashboard card. */
export const STAT_CARD = "rounded-2xl bg-surface p-4 shadow-card";

export function StatIcon({ src, tone }: { src: string; tone: keyof typeof STAT_TONES }) {
  return (
    <span className={`flex size-7 shrink-0 items-center justify-center ${STAT_TONES[tone]}`}>
      <MaskIcon src={src} size={24} />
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
