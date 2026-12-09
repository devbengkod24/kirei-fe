"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { FilterDatePicker } from "@/components/form/FilterDatePicker";
import { FilterField } from "@/components/form/FilterField";
import { FilterSelect } from "@/components/form/FilterSelect";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaskIcon } from "@/components/ui/MaskIcon";
import { Modal } from "@/components/ui/Modal";
import {
  addDaysToKey,
  formatDateLongWIB,
  formatTimeSpanWIB,
  toWibDateKey,
  wibToIso,
} from "@/lib/date";
import { lectureCourseName, resolveClassCardMeta } from "@/shared/room-grid/scheduleMeta";
import type { Building, FloorPlanRoom, UnitBooking } from "@/types/facility";
import type { ReservationSlot } from "@/types/reservation";
import { BOOKING_MODES, type BookingMode } from "./bookingMode";
import {
  crossFacultyApprover,
  defaultSchedule,
  rangesOverlap,
  roomBookingsOnDay,
  toIsoRange,
} from "./availability";
import { toRoomReservationRequest } from "./createReservation";
import { ReservationSteps, STEPS_BY_TYPE } from "./ReservationSteps";
import {
  ReservationSubmitDialog,
  type ReservationLinks,
} from "./ReservationSubmitDialog";
import { RoomBookingCalendar, type RoomSlotInspection } from "./RoomBookingCalendar";
import { toggleRoomSlotSelection, type RoomSksCell } from "./roomCalendarSegments";
import { RoomCheckoutBar } from "./RoomCheckoutBar";
import {
  ROOM_RESERVATION_FIELD_MAP,
  SCHEDULE_FIELDS,
  createRoomReservationSchema,
  type RoomReservationInput,
  type RoomReservationValues,
} from "./schema";
import {
  FieldError,
  RequiredMark,
  SUMMARY_INPUT,
  SUMMARY_LABEL,
  SummaryValue,
  SummaryWhen,
} from "./summaryParts";
import { useReservationSubmit } from "./useReservationSubmit";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import { useLiveBuildings, useLiveLectureBookings } from "@/shared/live-data/useLiveFacilities";
import { heldBookings, type ReservationOwner } from "@/shared/reservation-store/reservationStore";
import { useMockReservations } from "@/shared/reservation-store/useMockReservations";

export interface RoomReservationFormProps {
  buildings: Building[];
  bookings: UnitBooking[];
  /** ISO 8601 server time, for the default date and time */
  now: string;
  requester: { name: string; fakultasId: string | null };
  /**
   * The signed-in user. When set, a sent request is kept in the demo store: waiting for approval,
   * or approved right away in a mode that needs none (Reservasi Internal).
   */
  owner?: ReservationOwner;
  /** "internal" for an admin's own booking: no phone, letter, draft, or approval. */
  mode?: BookingMode;
  /** Lets admin_universitas pick a booked room to override it; the revoke flow (`override_bium`) is not built yet. */
  canUseBookedSlot?: boolean;
  /** Reservation rules shown via the info modal trigger in the checkout bar. */
  rules?: string[];
  purposePlaceholder?: string;
  links: ReservationLinks;
  /**
   * Height classes that make the form fill the desktop viewport below the page header,
   * so the page itself does not scroll (the calendar scrolls inside).
   */
  fitClassName?: string;
}

const ERROR = "text-[11px] text-danger";

function firstFloorId(building: Building | undefined) {
  return building?.floors[0]?.id ?? "";
}

export function RoomReservationForm({
  buildings: serverBuildings,
  bookings: serverBookings,
  now,
  requester,
  owner,
  mode = "request",
  canUseBookedSlot = false,
  rules = [],
  purposePlaceholder = "Contoh: Rapat pengurus bulanan",
  links,
  fitClassName = "lg:h-[calc(100dvh-7.25rem)]",
}: RoomReservationFormProps) {
  void canUseBookedSlot;
  const { askPhone, withLetter, withDraft, needsApproval, requesterLabel, submittedText, minDaysAhead } =
    BOOKING_MODES[mode];
  // "Empty" data mode: floor plans saved in Kelola Denah and buildings added in Kelola Gedung live in this browser.
  const allLiveBuildings = useLiveBuildings(serverBuildings);
  const buildings = useMemo(
    () => allLiveBuildings.filter((item) => isRoomBuilding(item) && item.isActive !== false && item.floors.length > 0),
    [allLiveBuildings],
  );
  const lectureBookings = useLiveLectureBookings(buildings, now);
  const schema = useMemo(
    () => createRoomReservationSchema(undefined, mode),
    [mode],
  );
  const defaults = useMemo((): RoomReservationInput => {
    const building = buildings.find((b) => b.floors.length > 0) ?? buildings[0];
    return {
      buildingId: building?.id ?? "",
      floorId: firstFloorId(building),
      date: defaultSchedule(new Date(now), minDaysAhead).date,
      selections: [],
      phone: "",
      purpose: "",
      letter: null,
      intent: "submit",
    };
  }, [buildings, now, minDaysAhead]);

  const form = useForm<RoomReservationInput, unknown, RoomReservationValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onTouched",
  });
  const { register, setValue, control, formState } = form;
  const { errors } = formState;

  const [buildingId, floorId, date, watchedSelections] = useWatch({
    control,
    name: ["buildingId", "floorId", "date", "selections"],
  });
  const selections = useMemo(() => watchedSelections ?? [], [watchedSelections]);

  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const [inspectedRoomId, setInspectedRoomId] = useState<string | null>(null);
  const [inspectedSlot, setInspectedSlot] = useState<RoomSlotInspection | null>(null);

  const flow = useReservationSubmit(form, {
    defaults,
    toRequest: toRoomReservationRequest,
    fieldMap: ROOM_RESERVATION_FIELD_MAP,
    onReset: () => {
      setSelectionNotice(null);
      setInspectedRoomId(null);
      setInspectedSlot(null);
    },
    toDraft: (values) => {
      const chosen = buildings.find((b) => b.id === values.buildingId);
      const floorRooms = chosen?.floors.find((f) => f.id === values.floorId)?.rooms ?? [];
      const codesById = new Map(floorRooms.map((room) => [room.id, room.code]));
      const slots: ReservationSlot[] = values.selections.map((item) => ({
        roomName: codesById.get(item.roomId) ?? item.roomId,
        startsAt: wibToIso(values.date, item.startTime),
        endsAt: wibToIso(values.date, item.endTime),
      }));
      const distinctRooms = [...new Set(slots.map((slot) => slot.roomName))];
      const isCrossFaculty = Boolean(chosen && chosen.fakultasId !== null && chosen.fakultasId !== requester.fakultasId);
      return {
        unitName: distinctRooms.join(", "),
        buildingName: chosen?.name,
        slots,
        purpose: values.purpose,
        borrowerFakultasId: requester.fakultasId,
        isCrossFaculty,
      };
    },
    owner,
    approvedOnSubmit: !needsApproval,
  });

  const todayKey = toWibDateKey(new Date(now));
  const building = buildings.find((b) => b.id === buildingId);
  const floor = building?.floors.find((f) => f.id === floorId);

  // Requests sent in this browser (demo store) take their room too, until kirei-api serves availability.
  const store = useMockReservations();
  const bookings = useMemo(() => {
    const roomIds = new Map(
      buildings.flatMap((b) => b.floors.flatMap((f) => f.rooms.map((room) => [room.code, room.id] as const))),
    );
    return [...serverBookings, ...lectureBookings, ...heldBookings(store, "ruangan", roomIds)];
  }, [serverBookings, lectureBookings, store, buildings]);

  // Drop conflicting selections if bookings update while the form is open.
  useEffect(() => {
    if (flow.result || !/^\d{4}-\d{2}-\d{2}$/.test(date) || selections.length === 0) return;
    const valid = selections.filter((item) => {
      const range = toIsoRange(date, item.startTime, item.endTime);
      if (!range) return false;
      return !bookings.some(
        (booking) => booking.unitId === item.roomId && rangesOverlap(booking.startsAt, booking.endsAt, range.startsAt, range.endsAt),
      );
    });
    if (valid.length !== selections.length) {
      setValue("selections", valid, { shouldValidate: Boolean(errors.selections) });
    }
  }, [bookings, date, selections, flow.result, setValue, errors.selections]);

  const approver =
    building && needsApproval
      ? crossFacultyApprover(requester.fakultasId, building)
      : null;

  const inspectedRoom = floor?.rooms.find((room) => room.id === inspectedRoomId) ?? null;
  const inspectedBookings = inspectedRoom
    ? roomBookingsOnDay(inspectedRoom.id, bookings, date)
    : [];

  const clearSelections = () => {
    setValue("selections", []);
    setSelectionNotice(null);
    setInspectedRoomId(null);
    setInspectedSlot(null);
  };

  const handleToggleSlot = (room: FloorPlanRoom, cells: readonly RoomSksCell[], slotIndex: number) => {
    setInspectedRoomId(null);
    const next = toggleRoomSlotSelection(selections, room.id, cells, slotIndex);
    if (next.error) {
      setSelectionNotice(next.error);
      return;
    }
    setSelectionNotice(null);
    setValue("selections", next.selections, { shouldValidate: Boolean(errors.selections) });
  };

  const handleClearRoom = (room: FloorPlanRoom) => {
    setSelectionNotice(null);
    setValue(
      "selections",
      selections.filter((item) => item.roomId !== room.id),
      { shouldValidate: Boolean(errors.selections) },
    );
  };

  const handleRemoveChip = (index: number) => {
    setSelectionNotice(null);
    setValue(
      "selections",
      selections.filter((_, idx) => idx !== index),
      { shouldValidate: Boolean(errors.selections) },
    );
  };

  if (buildings.length === 0) {
    return (
      <Card className="px-6 py-12 text-center">
        <p className="text-sm font-medium">
          Belum ada gedung yang bisa dipesan.
        </p>
        <p className="mt-1 text-xs text-muted">
          Data gedung dan ruangan belum tersedia. Coba lagi nanti.
        </p>
      </Card>
    );
  }

  const chooseBuilding = (id: string) => {
    setValue("buildingId", id, { shouldDirty: true });
    setValue("floorId", firstFloorId(buildings.find((b) => b.id === id)), { shouldDirty: true });
    clearSelections();
  };
  const chooseFloor = (id: string) => {
    setValue("floorId", id, { shouldDirty: true });
    clearSelections();
  };
  const buildingOptions = buildings.map((option) => ({ value: option.id, label: option.name }));
  const floorOptions = (building?.floors ?? []).map((option) => ({ value: option.id, label: String(option.number) }));

  const chooseDate = (dateKey: string) => {
    setValue("date", dateKey, { shouldDirty: true, shouldValidate: true });
    clearSelections();
  };

  const roomById = new Map((floor?.rooms ?? []).map((room) => [room.id, room]));
  const chips = selections.map((item) => ({
    key: `${item.roomId}-${item.startTime}-${item.endTime}`,
    roomCode: roomById.get(item.roomId)?.code ?? item.roomId,
    startTime: item.startTime,
    endTime: item.endTime,
  }));

  const calendar =
    floor && floor.rooms.length > 0 ? (
      <RoomBookingCalendar
        rooms={floor.rooms}
        bookings={bookings}
        dateKey={date}
        selections={selections}
        onToggleSlot={handleToggleSlot}
        onClearRoom={handleClearRoom}
        onInspect={(room) => setInspectedRoomId(room.id === inspectedRoomId ? null : room.id)}
        onInspectBooking={(detail) => {
          setInspectedRoomId(null);
          setInspectedSlot(detail);
        }}
        fill
        showHint={false}
      />
    ) : (
      <p className="flex min-h-48 flex-1 items-center justify-center rounded-lg border border-border px-6 text-center text-xs text-muted">
        Belum ada ruangan untuk lantai ini. Pilih lantai atau gedung lain.
      </p>
    );

  const inspectedPanel = inspectedRoom && (
    <div aria-live="polite" className="flex flex-col gap-1 rounded-md border border-border bg-page p-2.5 text-[11px]">
      <p className="flex items-start justify-between gap-2">
        <span className="font-semibold">
          Jadwal {inspectedRoom.code}
        </span>
        <button
          type="button"
          onClick={() => setInspectedRoomId(null)}
          className="-my-2 -mr-1 flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-primary underline-offset-4 hover:underline"
        >
          Tutup
        </button>
      </p>
      {inspectedBookings.length > 0 ? (
        <p className="text-muted">
          Terpakai pada {formatDateLongWIB(wibToIso(date, "12:00"))}:{" "}
          {inspectedBookings
            .map(
              (booking) =>
                `${formatTimeSpanWIB(booking.startsAt, booking.endsAt)} WIB${booking.label ? ` (${booking.label})` : ""}`,
            )
            .join(", ")}
          .
        </p>
      ) : (
        <p className="text-muted">
          Semua slot pada {formatDateLongWIB(wibToIso(date, "12:00"))} masih tersedia untuk ruangan ini.
        </p>
      )}
    </div>
  );

  const openReview = () => void flow.openSummary([...SCHEDULE_FIELDS]);

  const distinctRoomCodes = [...new Set(chips.map((chip) => chip.roomCode))];
  const dialogSubject =
    chips.length === 1
      ? `Reservasi ${chips[0].roomCode}`
      : `Reservasi ${distinctRoomCodes.join(", ")} (${chips.length} slot)`;

  const submitDialog = building && chips.length > 0 && (
    <ReservationSubmitDialog
      open={flow.dialogOpen}
      onClose={flow.close}
      title="Detail Pemesanan"
      subject={dialogSubject}
      approver={approver}
      submitting={formState.isSubmitting}
      onSubmit={flow.submit}
      result={flow.result}
      links={links}
      onCreateAnother={flow.createAnother}
      withLetter={withLetter}
      withDraft={withDraft}
      submittedText={submittedText}
    >
      <SummaryValue label={requesterLabel}>{requester.name}</SummaryValue>
      {askPhone && (
        <div className="flex flex-col gap-1">
          <label htmlFor="reservation-phone" className={SUMMARY_LABEL}>
            No HP<RequiredMark />
          </label>
          <input
            id="reservation-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="081234567890"
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "reservation-phone-error" : undefined}
            className={SUMMARY_INPUT}
            {...register("phone")}
          />
          <FieldError id="reservation-phone-error" message={errors.phone?.message} />
        </div>
      )}
      {chips.length === 1 ? (
        <SummaryWhen
          date={formatDateLongWIB(wibToIso(date, chips[0].startTime))}
          startTime={chips[0].startTime}
          endTime={chips[0].endTime}
          places={[
            { iconSrc: "/icons/building-solid.svg", iconWidth: 13, iconHeight: 15, label: building.name },
            { iconSrc: "/icons/classroom.svg", label: chips[0].roomCode },
          ]}
        />
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className={SUMMARY_LABEL}>Daftar Slot Dipilih ({chips.length} slot)</p>
          <div className="flex flex-col gap-1.5 rounded-md border border-border bg-page p-2.5 text-xs">
            <p className="font-medium text-ink">
              {building.name} · {formatDateLongWIB(wibToIso(date, "12:00"))}
            </p>
            <ul className="flex flex-col gap-1 pl-4 text-ink">
              {chips.map((chip) => (
                <li key={chip.key} className="list-disc tabular-nums">
                  {chip.roomCode} · {chip.startTime.replace(":", ".")} - {chip.endTime.replace(":", ".")} WIB
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="reservation-purpose" className={SUMMARY_LABEL}>
          Keperluan<RequiredMark />
        </label>
        <textarea
          id="reservation-purpose"
          rows={2}
          placeholder={purposePlaceholder}
          aria-invalid={errors.purpose ? true : undefined}
          aria-describedby={errors.purpose ? "reservation-purpose-error" : undefined}
          className={`${SUMMARY_INPUT} max-h-32 resize-y`}
          {...register("purpose")}
        />
        <FieldError id="reservation-purpose-error" message={errors.purpose?.message} />
      </div>
    </ReservationSubmitDialog>
  );

  const baseSteps = buildings.length > 1 ? STEPS_BY_TYPE.ruangan.slice(0, 2) : STEPS_BY_TYPE.ruanganInternal;
  const steps = withLetter ? [...baseSteps, STEPS_BY_TYPE.ruangan[2]] : baseSteps;

  // Full-width room reservation layout: top filters, full-width SKS calendar, and sticky checkout bar.
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => event.preventDefault()} className={`flex flex-col gap-3 ${fitClassName}`}>
        <Card className="p-4">
          <ReservationSteps steps={steps} />
        </Card>

        <section aria-label="Lokasi dan tanggal" className="flex flex-col gap-2">
          <div className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col">
          {/* Admin gedung manages one building, so there is nothing to pick; multi-building roles pick one. */}
          {buildings.length > 1 && (
            <FilterField label="Lokasi" htmlFor="reservation-building" icon="/icons/map-pin.svg" variant="card">
              <FilterSelect id="reservation-building" value={buildingId} options={buildingOptions} onChange={chooseBuilding} />
            </FilterField>
          )}
          <FilterField label="Lantai" htmlFor="reservation-floor" icon="/icons/stairs.svg" variant="card">
            <FilterSelect id="reservation-floor" value={floorId} options={floorOptions} onChange={chooseFloor} />
          </FilterField>
          <FilterField label="Tanggal" htmlFor="reservation-date" icon="/icons/calendar-outline.svg" variant="card">
            <FilterDatePicker
              id="reservation-date"
              value={date}
              min={addDaysToKey(todayKey, minDaysAhead)}
              invalid={Boolean(errors.date)}
              onChange={chooseDate}
            />
          </FilterField>
          </div>
          {minDaysAhead > 0 && (
            <p className="w-full px-1 text-[11px] text-muted">Ormawa dan UKM memesan paling cepat lusa.</p>
          )}
          {errors.date && <p className={`${ERROR} w-full px-1`}>{errors.date.message}</p>}
        </section>

        <Card className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          {/^\d{4}-\d{2}-\d{2}$/.test(date) && (
            <p className="flex items-center gap-2 px-1 text-[15px] leading-5 font-semibold">
              <MaskIcon src="/icons/calendar-outline.svg" size={18} className="text-secondary" />
              <time dateTime={date}>{formatDateLongWIB(wibToIso(date, "12:00"))}</time>
            </p>
          )}
          {calendar}
          {inspectedPanel}
        </Card>

        <RoomCheckoutBar
          chips={chips}
          onRemove={handleRemoveChip}
          onReview={openReview}
          rules={rules}
          error={selectionNotice ?? errors.selections?.message}
          approver={approver}
        />

        {submitDialog}
      </form>
      {inspectedSlot && (() => {
        const { room, booking, slot } = inspectedSlot;
        const bookingRange = `${formatTimeSpanWIB(booking.startsAt, booking.endsAt)} WIB`;
        const dateLabel = /^\d{4}-\d{2}-\d{2}$/.test(date) ? formatDateLongWIB(wibToIso(date, "12:00")) : date;
        if (booking.isLecture) {
          const meta = resolveClassCardMeta({
            startTimeWib: slot.start,
            courseCode: booking.courseCode,
            courseName: lectureCourseName(booking),
            classGroup: booking.classGroup,
            sessionNumber: booking.sessionNumber,
            classTimeStatus: booking.classTimeStatus,
          });
          const programLine = [booking.fakultasName, booking.studyProgram].filter(Boolean).join(" · ");
          return (
            <Modal
              open
              onClose={() => setInspectedSlot(null)}
              title="Detail Jadwal"
              titleAside={
                booking.scheduleId ? (
                  <span className="rounded-md bg-schedule-soft px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
                    <span className="sr-only">ID jadwal </span>
                    {booking.scheduleId}
                  </span>
                ) : undefined
              }
              footer={
                <Button variant="primary" onClick={() => setInspectedSlot(null)}>
                  Tutup
                </Button>
              }
            >
              <div className="flex flex-col gap-4 text-ink">
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-schedule-soft text-ink">
                    <MaskIcon src="/icons/classroom.svg" size={22} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-xs font-medium text-muted tabular-nums">{meta.courseCode}</p>
                    <h3 className="text-base font-semibold leading-snug text-balance">{meta.courseName}</h3>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                      {booking.sksCount ? (
                        <span className="rounded-full border border-schedule bg-schedule-soft px-2 py-0.5">{booking.sksCount} SKS</span>
                      ) : null}
                      <span className="rounded-full border border-border px-2 py-0.5 tabular-nums">Kelas {meta.classGroup}</span>
                    </div>
                    {programLine && <p className="text-xs text-muted">{programLine}</p>}
                  </div>
                </div>

                {booking.lecturerName && (
                  <section aria-label="Dosen 1" className="flex flex-col gap-2 border-t border-border pt-4">
                    <h4 className="text-xs font-semibold text-muted">Dosen 1</h4>
                    <div className="flex items-center gap-3">
                      <Avatar name={booking.lecturerName.replace(/^((Prof|Dr|Ir)\.\s*)+/, "")} size={40} />
                      <div className="flex min-w-0 flex-col">
                        <p className="text-sm font-medium">{booking.lecturerName}</p>
                        {booking.lecturerPhone && (
                          <a
                            href={`tel:${booking.lecturerPhone}`}
                            className="w-fit text-xs text-primary tabular-nums underline-offset-2 hover:underline"
                          >
                            {booking.lecturerPhone}
                          </a>
                        )}
                        {booking.lecturerId && <p className="text-xs text-muted tabular-nums">NIDN {booking.lecturerId}</p>}
                      </div>
                    </div>
                  </section>
                )}

                <section aria-label={`Sesi ${meta.sessionNumber}`} className="flex flex-col gap-2 border-t border-border pt-4">
                  <h4 className="text-xs font-semibold text-muted">
                    Sesi {meta.sessionNumber} · {meta.classTimeStatus}
                  </h4>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-page px-3 py-2.5">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="text-sm font-medium">{dateLabel}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted tabular-nums">
                        <MaskIcon src="/icons/clock-outline.svg" size={12} className="text-primary" />
                        {bookingRange}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary-soft px-2 py-1 text-xs font-semibold text-primary tabular-nums">
                      <MaskIcon src="/icons/room.svg" size={12} />
                      {room.code}
                    </span>
                  </div>
                </section>
              </div>
            </Modal>
          );
        }

        const bookingTitle = booking.bookerName || booking.label || "Dipesan";
        return (
          <Modal
            open
            onClose={() => setInspectedSlot(null)}
            title="Detail Pemesanan"
            footer={
              <Button variant="primary" onClick={() => setInspectedSlot(null)}>
                Tutup
              </Button>
            }
          >
            <div className="flex flex-col gap-4 text-ink">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-booked-soft text-ink">
                  <MaskIcon src="/icons/calendar-outline.svg" size={22} />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-base font-semibold leading-snug text-balance">{bookingTitle}</h3>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                    <span className="rounded-full border border-booked bg-booked-soft px-2 py-0.5">Sudah dipesan</span>
                  </div>
                  {booking.purpose && <p className="text-xs text-muted">{booking.purpose}</p>}
                </div>
              </div>

              <section aria-label="Waktu pemakaian" className="flex flex-col gap-2 border-t border-border pt-4">
                <h4 className="text-xs font-semibold text-muted">Waktu pemakaian</h4>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-page px-3 py-2.5">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm font-medium">{dateLabel}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted tabular-nums">
                      <MaskIcon src="/icons/clock-outline.svg" size={12} className="text-primary" />
                      {bookingRange}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary-soft px-2 py-1 text-xs font-semibold text-primary tabular-nums">
                    <MaskIcon src="/icons/room.svg" size={12} />
                    {room.code}
                  </span>
                </div>
              </section>
            </div>
          </Modal>
        );
      })()}
    </FormProvider>
  );
}
