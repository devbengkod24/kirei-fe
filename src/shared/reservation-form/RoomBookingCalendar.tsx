"use client";

import type { SksSlot } from "@/config/sks";
import { MaskIcon } from "@/components/ui/MaskIcon";
import type { FloorPlanRoom, UnitBooking } from "@/types/facility";
import { RoomLabel } from "@/shared/room-grid/RoomGridHeaders";
import { RoomGridLegend } from "@/shared/room-grid/RoomGridLegend";
import { lectureCourseName, resolveClassCardMeta } from "@/shared/room-grid/scheduleMeta";
import { ROOM_STICKY_CELL_CLASS, SksGridTable, sksBreakBorder } from "@/shared/room-grid/SksGridTable";
import {
  buildRoomSksCells,
  slotInChosenRange,
  type RoomSksBooking,
  type RoomSksCell,
} from "./roomCalendarSegments";
import type { RoomSlotSelection } from "./schema";

export interface RoomSlotInspection {
  room: FloorPlanRoom;
  booking: RoomSksBooking;
  slot: SksSlot;
}

export interface RoomBookingCalendarProps {
  rooms: FloorPlanRoom[];
  bookings: UnitBooking[];
  dateKey: string;
  selections: readonly RoomSlotSelection[];
  onToggleSlot: (room: FloorPlanRoom, cells: readonly RoomSksCell[], slotIndex: number) => void;
  onClearRoom?: (room: FloorPlanRoom) => void;
  onInspect: (room: FloorPlanRoom) => void;
  onInspectBooking?: (detail: RoomSlotInspection) => void;
  /** Grow to the parent's height (a flex column) instead of capping the table at 460px. */
  fill?: boolean;
  /** The "scroll right / click a free slot" hint next to the legend. */
  showHint?: boolean;
}

const LEGEND = [
  { label: "Dipilih", className: "border-plan-selected bg-plan-selected" },
  { label: "Jadwal Kuliah", className: "border-warning/40 border-l-[3px] border-l-warning-strong bg-warning-soft" },
  { label: "Dipesan", className: "border-danger/40 border-l-[3px] border-l-danger-strong bg-danger-soft" },
  { label: "Tersedia", className: "border-border bg-surface" },
];

const displayTime = (time: string) => time.replace(":", ".");

/**
 * Room-by-SKS-slot booking calendar: sticky room column on the left and 15 SKS slot columns
 * (`07.00-21.00 WIB` with campus breaks) across the top. Scroll right for later SKS slots and
 * click free cells to choose a room and time range.
 */
export function RoomBookingCalendar({
  rooms,
  bookings,
  dateKey,
  selections,
  onToggleSlot,
  onClearRoom,
  onInspect,
  onInspectBooking,
  fill = false,
  showHint = true,
}: RoomBookingCalendarProps) {
  return (
    <div className={`flex flex-col gap-2 ${fill ? "min-h-0 flex-1" : ""}`}>
      <RoomGridLegend
        items={LEGEND}
        ariaLabel="Keterangan warna kalender"
        className="gap-2 px-1"
        hint={
          showHint
            ? "Geser ke kanan untuk slot SKS lain. Klik slot kosong untuk memilih ruangan dan rentang SKS."
            : undefined
        }
      />

      <SksGridTable
        caption="Kalender ketersediaan ruangan per slot SKS, 07.00 sampai 21.00 WIB"
        slotWidthClassName="w-44 min-w-44"
        scrollClassName={`rounded-lg border border-border ${fill ? "min-h-60 flex-1 lg:min-h-0" : "max-h-[460px]"}`}
      >
        {rooms.map((room) => {
              const roomSelections = selections.filter((item) => item.roomId === room.id);
              const isSelectedRoom = roomSelections.length > 0;
              const cells = buildRoomSksCells(room.id, bookings, dateKey);

              return (
                <tr key={room.id}>
                  <th scope="row" className={`${ROOM_STICKY_CELL_CLASS} p-0 align-stretch`}>
                    <button
                      type="button"
                      aria-pressed={isSelectedRoom}
                      onClick={() => (isSelectedRoom && onClearRoom ? onClearRoom(room) : onInspect(room))}
                      title={isSelectedRoom ? `Batalkan semua pilihan di ${room.code}` : `Lihat jadwal ${room.code}`}
                      className={`flex h-full min-h-[60px] w-full cursor-pointer flex-col items-start justify-center px-3 py-2 text-left transition-colors ${
                        isSelectedRoom
                          ? "bg-plan-selected text-on-primary"
                          : "bg-surface text-ink hover:bg-primary-soft"
                      }`}
                    >
                      <RoomLabel code={room.code} category={room.category} selected={isSelectedRoom} />
                      {isSelectedRoom && (
                        <span className="mt-0.5 text-[10px] font-medium text-on-primary/90">
                          {roomSelections.length} slot dipilih
                        </span>
                      )}
                    </button>
                  </th>

                  {cells.map((cell, index) => {
                    const { slot, booking } = cell;
                    const slotRange = `${displayTime(slot.start)} - ${displayTime(slot.end)}`;
                    const breakClass = sksBreakBorder(slot);

                    if (booking) {
                      if (booking.isLecture) {
                        const meta = resolveClassCardMeta({
                          startTimeWib: slot.start,
                          courseCode: booking.courseCode,
                          courseName: lectureCourseName(booking),
                          classGroup: booking.classGroup,
                          sessionNumber: booking.sessionNumber,
                          classTimeStatus: booking.classTimeStatus,
                        });
                        const openDetail = () =>
                          onInspectBooking
                            ? onInspectBooking({ room, booking, slot })
                            : onInspect(room);
                        return (
                          <td
                            key={slot.slot}
                            className={`border-r border-b border-border bg-warning-soft/30 p-1.5 align-stretch last:border-r-0 ${breakClass}`}
                          >
                            <div
                              title={`${room.code}: ${meta.courseCode} ${meta.courseName} (${slotRange} WIB)`}
                              className="flex h-full min-h-[8.5rem] w-full flex-col items-center justify-between gap-2 rounded-md border border-warning/35 border-l-[3px] border-l-warning-strong bg-surface px-2 py-2.5 text-center text-ink"
                            >
                              <div className="flex w-full flex-col items-center gap-1">
                                <span className="max-w-full truncate text-[11px] font-semibold tracking-wide text-primary tabular-nums">
                                  {meta.courseCode}
                                </span>
                                <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink">
                                  {meta.courseName}
                                </span>
                                <span className="inline-flex max-w-full truncate rounded-full border border-border bg-page px-2 py-0.5 text-[10px] font-medium text-ink">
                                  {meta.classGroup}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-medium text-ink">
                                  <MaskIcon src="/icons/clock-outline.svg" size={10} className="text-warning-strong" />
                                  Sesi {meta.sessionNumber}
                                </span>
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    meta.classTimeStatus === "Malam"
                                      ? "border border-border bg-page text-ink"
                                      : "bg-primary-soft text-primary"
                                  }`}
                                >
                                  {meta.classTimeStatus}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={openDetail}
                                aria-label={`${room.code} slot ${slot.slot} (${slotRange} WIB) terpakai: ${meta.courseName}. Detil`}
                                className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-md border border-primary/35 bg-primary-soft px-4 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                              >
                                Detil
                              </button>
                            </div>
                          </td>
                        );
                      }

                      const title = booking.bookerName || booking.label || "Dipesan";
                      const openDetail = () =>
                        onInspectBooking
                          ? onInspectBooking({ room, booking, slot })
                          : onInspect(room);
                      return (
                        <td
                          key={slot.slot}
                          className={`border-r border-b border-border bg-danger-soft/35 p-1.5 align-stretch last:border-r-0 ${breakClass}`}
                        >
                          <div
                            title={`${room.code}: ${title} (${slotRange} WIB)`}
                            className="flex h-full min-h-[8.5rem] w-full flex-col items-center justify-between gap-2 rounded-md border border-danger/35 border-l-[3px] border-l-danger-strong bg-surface px-2 py-2.5 text-center text-danger"
                          >
                            <div className="flex w-full flex-col items-center gap-1">
                              <span className="inline-flex rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-medium text-danger">
                                Dipesan
                              </span>
                              <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink">
                                {title}
                              </span>
                              {booking.purpose && (
                                <span className="line-clamp-2 text-[10px] leading-tight text-muted">
                                  {booking.purpose}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={openDetail}
                              aria-label={`${room.code} slot ${slot.slot} (${slotRange} WIB) terpakai: ${title}. Detil`}
                              className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-md border border-primary/35 bg-primary-soft px-4 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                            >
                              Detil
                            </button>
                          </div>
                        </td>
                      );
                    }

                    const isPickedCell = roomSelections.some((selection) =>
                      slotInChosenRange(slot, selection.startTime, selection.endTime),
                    );

                    return (
                      <td
                        key={slot.slot}
                        className={`border-r border-b border-border p-1 align-stretch last:border-r-0 ${breakClass} ${
                          isPickedCell ? "bg-primary-soft/65" : "bg-surface"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isPickedCell}
                          onClick={() => onToggleSlot(room, cells, index)}
                          title={`${isPickedCell ? "Batalkan" : "Pilih"} ${room.code} (${slotRange} WIB)`}
                          aria-label={`${isPickedCell ? "Batalkan" : "Pilih"} ${room.code} slot ${slot.slot} (${slotRange} WIB)`}
                          className={`group flex h-full min-h-14 w-full cursor-pointer flex-col items-center justify-center rounded-md border px-1.5 py-1 text-center transition-colors ${
                            isPickedCell
                              ? "border-plan-selected bg-plan-selected text-on-primary"
                              : "border-transparent text-muted hover:border-dashed hover:border-primary/60 hover:bg-primary-soft hover:text-primary focus-visible:border-dashed focus-visible:border-primary focus-visible:bg-primary-soft focus-visible:text-primary"
                          }`}
                        >
                          {isPickedCell ? (
                            <span className="truncate text-[11px] font-medium leading-tight">Dipilih</span>
                          ) : (
                            <>
                              <span aria-hidden="true" className="text-xs font-medium group-hover:hidden group-focus-visible:hidden">
                                -
                              </span>
                              <span className="hidden truncate text-[11px] font-medium leading-tight group-hover:inline group-focus-visible:inline">
                                Pilih
                              </span>
                            </>
                          )}
                        </button>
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
