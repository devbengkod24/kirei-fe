"use client";

import { useMemo } from "react";
import { SKS_SLOTS, type SksSlot } from "@/config/sks";
import { RoomLabel } from "@/shared/room-grid/RoomGridHeaders";
import { RoomGridLegend } from "@/shared/room-grid/RoomGridLegend";
import { resolveClassCardMeta } from "@/shared/room-grid/scheduleMeta";
import { ROOM_STICKY_CELL_CLASS, SksGridTable, sksBreakBorder } from "@/shared/room-grid/SksGridTable";
import type { FloorPlanRoom } from "@/types/facility";
import { itemKey, type TimelineItem } from "@/shared/floor-timeline/timelineDetail";
import type { ReservationRecord } from "@/types/reservation";
import type { ClassSchedule } from "@/types/schedule";
import { buildSksMatrix } from "./sksMatrix";

export interface SksScheduleMatrixProps {
  /** Rooms of the floor; the type is shown under the code, as in the booking calendar. */
  rooms: Pick<FloorPlanRoom, "id" | "code" | "category">[];
  dateKey: string;
  reservations: ReservationRecord[];
  schedules: ClassSchedule[];
  activeKey: string | null;
  onOpen: (item: TimelineItem, anchor: HTMLElement, container: HTMLElement) => void;
}

const LEGEND = [
  { label: "Jadwal Siadin", className: "border-warning/40 border-l-[3px] border-l-warning-strong bg-warning-soft" },
  { label: "Reservasi", className: "border-primary/30 border-l-[3px] border-l-primary bg-primary-soft" },
];

const displayTime = (time: string) => time.replace(":", ".");

function SlotCard({
  item,
  roomCode,
  slot,
  active,
  onOpen,
}: {
  item: TimelineItem;
  roomCode: string;
  slot: SksSlot;
  active: boolean;
  onOpen: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const slotRange = `${displayTime(slot.start)} - ${displayTime(slot.end)} WIB`;
  const activeRing = active ? "ring-2 ring-primary ring-offset-1" : "";

  if (item.kind === "siadin") {
    const { lecturerName, sksCount } = item.schedule;
    const meta = resolveClassCardMeta({
      startTimeWib: slot.start,
      courseCode: item.schedule.courseCode,
      courseName: item.schedule.courseName,
      classGroup: item.schedule.classGroup,
      sessionNumber: item.schedule.sessionNumber,
      classTimeStatus: item.schedule.classTimeStatus,
    });
    return (
      <div
        data-slot-card
        title={`${meta.courseCode} ${meta.courseName} (${slotRange}) - ${lecturerName}`}
        className={`flex w-full flex-col gap-1.5 rounded-md border border-warning/35 border-l-[3px] border-l-warning-strong bg-surface p-2 text-left transition-colors ${activeRing}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-semibold tracking-wide text-muted tabular-nums">
            {meta.courseCode}
          </span>
          <span
            className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-medium ${
              meta.classTimeStatus === "Malam"
                ? "border border-border bg-page text-ink"
                : "bg-primary-soft text-primary"
            }`}
          >
            {meta.classTimeStatus}
          </span>
        </div>
        <span className="line-clamp-2 text-xs font-semibold leading-snug text-primary">{meta.courseName}</span>
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex w-fit max-w-full truncate rounded-sm border border-border bg-page px-1.5 py-0.5 text-[10px] font-medium text-ink">
            {meta.classGroup}
          </span>
          <span className="shrink-0 rounded-sm bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-ink">
            Sesi {meta.sessionNumber}
          </span>
          {sksCount && (
            <span className="shrink-0 rounded-sm bg-page px-1.5 py-0.5 text-[10px] text-muted">
              {sksCount} SKS
            </span>
          )}
        </div>
        <span className="truncate text-[11px] leading-tight text-muted">{lecturerName}</span>
        <button
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
          aria-expanded={active}
          aria-label={`${roomCode} slot ${slot.slot} (${slotRange}), ${meta.courseName}, ${meta.classGroup}, Sesi ${meta.sessionNumber}, ${meta.classTimeStatus}. Detil`}
          className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center rounded-sm border border-primary/35 bg-primary-soft px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
        >
          Detil
        </button>
      </div>
    );
  }

  const { bookerName, purpose } = item.reservation;
  return (
    <div
      data-slot-card
      title={`${bookerName} (${slotRange}) - ${purpose}`}
      className={`flex w-full flex-col gap-1.5 rounded-md border border-primary/25 border-l-[3px] border-l-primary bg-surface p-2 text-left transition-colors ${activeRing}`}
    >
      <span className="w-fit rounded-sm bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary">
        Reservasi
      </span>
      <span className="line-clamp-2 text-xs font-semibold leading-snug text-ink">{bookerName}</span>
      <span className="line-clamp-2 text-[11px] leading-tight text-muted">{purpose}</span>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={active}
        aria-label={`${roomCode} slot ${slot.slot} (${slotRange}), reservasi oleh ${bookerName}. Detil`}
        className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center rounded-sm border border-primary/35 bg-primary-soft px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
      >
        Detil
      </button>
    </div>
  );
}

/**
 * Room-by-SKS-slot schedule matrix for Kelola Jadwal: sticky room column on the left and 15
 * 50-minute SKS slot columns (07.00-21.00 WIB with campus breaks) across the top, styled with
 * KIREI design tokens.
 */
export function SksScheduleMatrix({ rooms, dateKey, reservations, schedules, activeKey, onOpen }: SksScheduleMatrixProps) {
  const roomCodes = useMemo(() => rooms.map((room) => room.code), [rooms]);
  const matrix = useMemo(
    () => buildSksMatrix(roomCodes, dateKey, schedules, reservations),
    [roomCodes, dateKey, schedules, reservations],
  );

  const openPopover = (item: TimelineItem) => (event: React.MouseEvent<HTMLButtonElement>) => {
    const container = event.currentTarget.closest<HTMLElement>("[data-timeline-scroller]");
    const anchor = event.currentTarget.closest<HTMLElement>("[data-slot-card]") ?? event.currentTarget;
    if (container) onOpen(item, anchor, container);
  };

  return (
    <div className="flex flex-col gap-3">
      <RoomGridLegend
        items={LEGEND}
        hint="Geser ke kanan untuk melihat slot SKS lainnya. Klik Detil untuk melihat info lengkap."
      />

      <SksGridTable
        caption="Matriks jadwal ruangan per slot SKS, 07.00 sampai 21.00 WIB"
        slotWidthClassName="w-48 min-w-48"
        scrollClassName="max-h-[70vh] border-y border-border"
        trackScroll
      >
        {rooms.map((room) => {
              const cells = matrix.get(room.code) ?? [];
              return (
                <tr key={room.id}>
                  <th scope="row" className={`${ROOM_STICKY_CELL_CLASS} px-3 py-3 align-middle`}>
                    <RoomLabel code={room.code} category={room.category} />
                  </th>

                  {SKS_SLOTS.map((slot, index) => {
                    const items = cells[index] ?? [];
                    const breakClass = sksBreakBorder(slot);

                    if (items.length === 0) {
                      return (
                        <td
                          key={slot.slot}
                          className={`border-r border-b border-border bg-page/30 px-2 py-3 text-center align-middle last:border-r-0 ${breakClass}`}
                        >
                          <span aria-label="Kosong" className="text-xs text-muted/65">
                            -
                          </span>
                        </td>
                      );
                    }

                    const hasSiadin = items.some((entry) => entry.kind === "siadin");
                    return (
                      <td
                        key={slot.slot}
                        className={`border-r border-b border-border p-1.5 align-top last:border-r-0 ${breakClass} ${
                          hasSiadin ? "bg-warning-soft/30" : "bg-primary-soft/60"
                        }`}
                      >
                        <div className="flex flex-col gap-1.5">
                          {items.map((item) => {
                            const key = itemKey(item);
                            return (
                              <SlotCard
                                key={`${slot.slot}-${key}`}
                                item={item}
                                roomCode={room.code}
                                slot={slot}
                                active={key === activeKey}
                                onOpen={openPopover(item)}
                              />
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
      </SksGridTable>
    </div>
  );
}
