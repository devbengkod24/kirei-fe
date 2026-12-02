"use client";

import type { SksSlot } from "@/config/sks";
import type { FloorPlanRoom, UnitBooking } from "@/types/facility";
import type { RoomStatus } from "./availability";
import { RoomLabel } from "@/shared/room-grid/RoomGridHeaders";
import { RoomGridLegend } from "@/shared/room-grid/RoomGridLegend";
import { lectureCourseName, resolveClassCardMeta } from "@/shared/room-grid/scheduleMeta";
import { ROOM_STICKY_CELL_CLASS, SksGridTable, sksBreakBorder } from "@/shared/room-grid/SksGridTable";
import { buildRoomSksCells, pickSksSlotRange, slotInChosenRange, type RoomSksBooking } from "./roomCalendarSegments";

export interface RoomSlotInspection {
  room: FloorPlanRoom;
  booking: RoomSksBooking;
  slot: SksSlot;
}

export interface RoomBookingCalendarProps {
  rooms: FloorPlanRoom[];
  bookings: UnitBooking[];
  dateKey: string;
  startTime: string;
  endTime: string;
  statuses: ReadonlyMap<string, { status: RoomStatus; selectable: boolean }>;
  selectedRoomId: string;
  onSelectRoom: (room: FloorPlanRoom) => void;
  onPickGap: (room: FloorPlanRoom, startTime: string, endTime: string) => void;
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
  startTime,
  endTime,
  statuses,
  selectedRoomId,
  onSelectRoom,
  onPickGap,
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
              const info = statuses.get(room.id) ?? { status: "available" as RoomStatus, selectable: true };
              const filtered = info.status === "filtered";
              const isSelectedRoom = room.id === selectedRoomId && info.selectable;
              const cells = buildRoomSksCells(room.id, bookings, dateKey);

              return (
                <tr key={room.id} className={filtered ? "opacity-45" : ""}>
                  <th scope="row" className={`${ROOM_STICKY_CELL_CLASS} p-0 align-stretch`}>
                    <button
                      type="button"
                      aria-pressed={isSelectedRoom}
                      onClick={() => (info.selectable ? onSelectRoom(room) : onInspect(room))}
                      className={`flex h-full min-h-[60px] w-full cursor-pointer flex-col items-start justify-center px-3 py-2 text-left transition-colors ${
                        isSelectedRoom
                          ? "bg-plan-selected text-on-primary"
                          : info.selectable
                            ? "bg-surface text-ink hover:bg-primary-soft"
                            : "bg-page text-muted hover:bg-danger-soft/40"
                      }`}
                    >
                      <RoomLabel code={room.code} category={room.category} selected={isSelectedRoom} />
                    </button>
                  </th>

                  {cells.map((cell, index) => {
                    const { slot, booking } = cell;
                    const slotRange = `${displayTime(slot.start)} - ${displayTime(slot.end)}`;
                    const breakClass = sksBreakBorder(slot);
                    const inChosenTime = !filtered && slotInChosenRange(slot, startTime, endTime);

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
                            className={`border-r border-b border-border bg-warning-soft/30 p-1.5 align-top last:border-r-0 ${breakClass}`}
                          >
                            <div
                              title={`${room.code}: ${meta.courseCode} ${meta.courseName} (${slotRange} WIB)`}
                              className="flex min-h-[7.25rem] w-full flex-col justify-between gap-1.5 rounded-md border border-warning/35 border-l-[3px] border-l-warning-strong bg-surface p-2 text-left text-ink"
                            >
                              <div className="flex flex-col gap-1">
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
                                <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-ink">
                                  {meta.courseName}
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="max-w-full truncate rounded-sm border border-border bg-page px-1.5 py-0.5 text-[10px] font-medium text-ink">
                                    {meta.classGroup}
                                  </span>
                                  <span className="shrink-0 rounded-sm bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-ink">
                                    Sesi {meta.sessionNumber}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={openDetail}
                                aria-label={`${room.code} slot ${slot.slot} (${slotRange} WIB) terpakai: ${meta.courseName}. Detil`}
                                className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center rounded-sm border border-primary/35 bg-primary-soft px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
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
                          className={`border-r border-b border-border bg-danger-soft/35 p-1.5 align-top last:border-r-0 ${breakClass}`}
                        >
                          <div
                            title={`${room.code}: ${title} (${slotRange} WIB)`}
                            className="flex min-h-[7.25rem] w-full flex-col justify-between gap-1.5 rounded-md border border-danger/35 border-l-[3px] border-l-danger-strong bg-surface p-2 text-left text-danger"
                          >
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex w-fit rounded-sm bg-danger-soft px-1.5 py-0.5 text-[10px] font-medium text-danger">
                                Dipesan
                              </span>
                              <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-ink">
                                {title}
                              </span>
                              {booking.purpose && (
                                <span className="line-clamp-1 text-[10px] text-muted">{booking.purpose}</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={openDetail}
                              aria-label={`${room.code} slot ${slot.slot} (${slotRange} WIB) terpakai: ${title}. Detil`}
                              className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center rounded-sm border border-primary/35 bg-primary-soft px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
                            >
                              Detil
                            </button>
                          </div>
                        </td>
                      );
                    }

                    if (filtered) {
                      return (
                        <td
                          key={slot.slot}
                          className={`border-r border-b border-border bg-page/40 p-1 text-center align-middle last:border-r-0 ${breakClass}`}
                        >
                          <span aria-hidden="true" className="text-xs text-muted/60">
                            -
                          </span>
                        </td>
                      );
                    }

                    const isPickedCell = isSelectedRoom && inChosenTime;
                    const nextRange = pickSksSlotRange(cells, index, isSelectedRoom, startTime, endTime);

                    return (
                      <td
                        key={slot.slot}
                        className={`border-r border-b border-border p-1 align-middle last:border-r-0 ${breakClass} ${
                          inChosenTime ? "bg-primary-soft/65" : "bg-surface"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isPickedCell}
                          // null: the only chosen slot was clicked, so the room is unselected
                          onClick={() =>
                            nextRange ? onPickGap(room, nextRange.startTime, nextRange.endTime) : onSelectRoom(room)
                          }
                          title={
                            nextRange
                              ? `Pilih ${room.code} (${displayTime(nextRange.startTime)} - ${displayTime(nextRange.endTime)} WIB)`
                              : `Batalkan pilihan ${room.code}`
                          }
                          aria-label={`${isPickedCell ? "Batalkan" : "Pilih"} ${room.code} slot ${slot.slot} (${slotRange} WIB)`}
                          className={`flex min-h-12 w-full cursor-pointer flex-col items-center justify-center rounded-md border px-1.5 py-1 text-center transition-colors ${
                            isPickedCell
                              ? "border-plan-selected bg-plan-selected text-on-primary"
                              : "border-transparent text-transparent hover:border-dashed hover:border-primary/60 hover:bg-primary-soft hover:text-primary focus-visible:border-dashed focus-visible:border-primary focus-visible:bg-primary-soft focus-visible:text-primary"
                          }`}
                        >
                          <span className="truncate text-[11px] font-medium leading-tight">
                            {isPickedCell ? "Dipilih" : `Pilih`}
                          </span>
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
