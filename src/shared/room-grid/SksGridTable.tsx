import type { ReactNode } from "react";
import type { SksSlot } from "@/config/sks";
import { RoomColumnHeader, SksSlotHeaders } from "./RoomGridHeaders";

/** Sticky left column styling shared by room rows across SKS tables. */
export const ROOM_STICKY_CELL_CLASS =
  "sticky left-0 z-20 w-28 min-w-28 border-r border-b border-border bg-surface";

/** Divider border separating SKS slots before and after an institutional break. */
export function sksBreakBorder(slot: Pick<SksSlot, "afterBreak">): string {
  return slot.afterBreak ? "border-l-2 border-l-border" : "";
}

export interface SksGridTableProps {
  caption: string;
  slotWidthClassName: string;
  scrollClassName: string;
  /** Adds `data-timeline-scroller` on the scroll wrapper so card popovers can anchor inside it. */
  trackScroll?: boolean;
  children: ReactNode;
}

/** Scrollable SKS matrix shell with sticky room column header, SKS headers, and caption. */
export function SksGridTable({
  caption,
  slotWidthClassName,
  scrollClassName,
  trackScroll = false,
  children,
}: SksGridTableProps) {
  return (
    <div
      data-timeline-scroller={trackScroll ? "" : undefined}
      className={`overflow-auto bg-surface ${scrollClassName}`}
    >
      <table className="w-max min-w-full border-separate border-spacing-0 text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <RoomColumnHeader />
            <SksSlotHeaders widthClassName={slotWidthClassName} />
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
