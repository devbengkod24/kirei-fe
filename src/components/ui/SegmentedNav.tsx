import Link from "next/link";

export interface SegmentedNavItem {
  label: string;
  href: string;
  active: boolean;
}

export interface SegmentedNavProps {
  /** Accessible name of the group, e.g. "Jenis reservasi". */
  label: string;
  items: SegmentedNavItem[];
}

/** Segmented picker whose options are links, so the choice lives in the URL. */
export function SegmentedNav({ label, items }: SegmentedNavProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex w-full gap-1 rounded-xl bg-surface p-1 shadow-card sm:inline-flex sm:w-auto">
        {items.map((item) => (
          <li key={item.href} className="flex-1 sm:flex-none">
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-xs transition-colors sm:min-w-32 sm:px-4 sm:whitespace-nowrap ${
                item.active ? "bg-secondary-strong font-medium text-on-secondary shadow-segment" : "font-medium text-muted hover:bg-page hover:text-on-secondary"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
