"use client";

import type { SksSlot } from "@/config/sks";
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
  { label: "Dipilih", className: "border-secondary-strong bg-secondary-strong" },
  { label: "Jadwal Kuliah", className: "border-schedule bg-schedule-soft" },
  { label: "Dipesan", className: "border-booked bg-booked-soft" },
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
        scrollClassName={`rounded-xl border border-border ${fill ? "min-h-60 flex-1 lg:min-h-0" : "max-h-[460px]"}`}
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
                          ? "bg-secondary-strong text-on-secondary"
                          : "bg-surface text-ink hover:bg-secondary-soft"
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
                    const breakClass = sksBreakBorder(slot);

                    if (booking) {
                      // One card per booking: later slots of the same booking are covered by the first cell's colSpan.
                      if (index > 0 && cells[index - 1].booking === booking) return null;
                      let span = 1;
                      while (cells[index + span]?.booking === booking) span += 1;
                      const lastSlot = cells[index + span - 1].slot;
                      const range = `${displayTime(slot.start)} - ${displayTime(lastSlot.end)}`;
                      const slotLabel = span > 1 ? `slot ${slot.slot}-${lastSlot.slot}` : `slot ${slot.slot}`;
                      const openDetail = () =>
                        onInspectBooking ? onInspectBooking({ room, booking, slot }) : onInspect(room);

                      let title: string;
                      let meta: string;
                      let detail: string | null = null;
                      let status: string;
                      if (booking.isLecture) {
                        const classMeta = resolveClassCardMeta({
                          startTimeWib: slot.start,
                          courseCode: booking.courseCode,
                          courseName: lectureCourseName(booking),
                          classGroup: booking.classGroup,
                          sessionNumber: booking.sessionNumber,
                          classTimeStatus: booking.classTimeStatus,
                        });
                        title = classMeta.courseName;
                        meta = `${classMeta.courseCode} · ${classMeta.classGroup}`;
                        detail = `Sesi ${classMeta.sessionNumber} · ${classMeta.classTimeStatus}`;
                        status = "jadwal kuliah";
                      } else {
                        title = booking.bookerName || booking.label || "Dipesan";
                        meta = booking.purpose ? `Dipesan · ${booking.purpose}` : "Dipesan";
                        status = "dipesan";
                      }

                      return (
                        <td
                          key={slot.slot}
                          colSpan={span}
                          className={`border-r border-b border-border bg-page p-1.5 align-stretch last:border-r-0 ${breakClass}`}
                        >
                          {/* The whole card opens the detail for mouse and touch; Detil stays the keyboard and
                              screen-reader target, and its click bubbles up to this handler. */}
                          <div
                            title={`${room.code}: ${title} (${range} WIB)`}
                            onClick={openDetail}
                            className={`flex h-full min-h-24 w-full cursor-pointer gap-4 rounded-xl border p-2.5 text-left text-ink transition-[filter] hover:brightness-[0.97] ${
                              span > 1 ? "items-center justify-between" : "flex-col justify-between gap-2"
                            } ${booking.isLecture ? "border-schedule bg-schedule-soft" : "border-booked bg-booked-soft"}`}
                          >
                            {/* On a card wider than the view, the text sticks beside the room column and Detil to the
                                right edge of the view, so both stay in sight while the calendar scrolls. */}
                            <div className="sticky left-30 flex min-w-0 max-w-md flex-col gap-0.5">
                              <span className="line-clamp-2 text-xs font-semibold leading-snug">{title}</span>
                              <span className="line-clamp-1 text-[11px] leading-tight text-ink/75 tabular-nums">{meta}</span>
                              {detail && <span className="line-clamp-1 text-[11px] leading-tight text-ink/75">{detail}</span>}
                              <span className="text-[11px] leading-tight text-ink/75 tabular-nums">{range}</span>
                            </div>
                            <button
                              type="button"
                              aria-label={`${room.code} ${slotLabel} (${range} WIB) ${status}: ${title}. Detil`}
                              className={`inline-flex min-h-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-primary/35 bg-surface px-4 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${
                                span > 1 ? "sticky right-3" : "self-end"
                              }`}
                            >
                              Detil
                            </button>
                          </div>
                        </td>
                      );
                    }

                    const slotRange = `${displayTime(slot.start)} - ${displayTime(slot.end)}`;
                    const isPickedCell = roomSelections.some((selection) =>
                      slotInChosenRange(slot, selection.startTime, selection.endTime),
                    );

                    return (
                      <td
                        key={slot.slot}
                        className={`border-r border-b border-border p-1 align-stretch last:border-r-0 ${breakClass} ${
                          isPickedCell ? "bg-secondary-soft/65" : "bg-surface"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isPickedCell}
                          onClick={() => onToggleSlot(room, cells, index)}
                          title={`${isPickedCell ? "Batalkan" : "Pilih"} ${room.code} (${slotRange} WIB)`}
                          aria-label={`${isPickedCell ? "Batalkan" : "Pilih"} ${room.code} slot ${slot.slot} (${slotRange} WIB)`}
                          className={`group flex h-full min-h-14 w-full cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-center transition-colors ${
                            isPickedCell
                              ? "border-secondary-strong bg-secondary-strong text-on-secondary"
                              : "border-transparent text-muted hover:border-dashed hover:border-secondary-ink hover:bg-secondary-soft hover:text-secondary-ink focus-visible:border-dashed focus-visible:border-secondary-strong focus-visible:bg-secondary-soft focus-visible:text-secondary-ink"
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
