"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { SelectInput } from "@/components/form/Field";
import { FILTER_INPUT_CLASS, FILTER_SELECT_CLASS, FilterField } from "@/components/form/FilterField";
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
import { BOOKING_MODES, type BookingMode } from "./bookingMode";
import {
  crossFacultyApprover,
  defaultSchedule,
  roomBookingsOnDay,
  roomStatus,
  toIsoRange,
} from "./availability";
import { toRoomReservationRequest } from "./createReservation";
import { ROOM_STATUS_LABEL } from "./labels";
import { ReviewButton } from "./LetterPanel";
import { ReservationSteps, STEPS_BY_TYPE } from "./ReservationSteps";
import {
  ReservationSubmitDialog,
  type ReservationLinks,
} from "./ReservationSubmitDialog";
import { RoomBookingCalendar, type RoomSlotInspection } from "./RoomBookingCalendar";
import { RoomPreview } from "./RoomPreview";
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
  /** Reservation rules shown under the floor plan, from the API. */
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
      ...defaultSchedule(new Date(now), minDaysAhead),
      roomId: "",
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

  const [buildingId, floorId, date, startTime, endTime, roomId] = useWatch({
    control,
    name: ["buildingId", "floorId", "date", "startTime", "endTime", "roomId"],
  });
  // Reason panel for a room that cannot be picked; it closes once that room becomes pickable again.
  const [inspectedRoomId, setInspectedRoomId] = useState<string | null>(null);
  const [inspectedSlot, setInspectedSlot] = useState<RoomSlotInspection | null>(null);
  const flow = useReservationSubmit(form, {
    defaults,
    toRequest: toRoomReservationRequest,
    fieldMap: ROOM_RESERVATION_FIELD_MAP,
    onReset: () => {
      setInspectedRoomId(null);
      setInspectedSlot(null);
    },
    toDraft: (values) => {
      const chosen = buildings.find((b) => b.id === values.buildingId);
      const isCrossFaculty = Boolean(chosen && chosen.fakultasId !== null && chosen.fakultasId !== requester.fakultasId);
      return {
        unitName:
          chosen?.floors.find((f) => f.id === values.floorId)?.rooms.find((room) => room.id === values.roomId)?.code ??
          values.roomId,
        buildingName: chosen?.name,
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
  const range = toIsoRange(date, startTime, endTime);

  // Requests sent in this browser (demo store) take their room too, until kirei-api serves availability.
  const store = useMockReservations();
  const bookings = useMemo(() => {
    const roomIds = new Map(
      buildings.flatMap((b) => b.floors.flatMap((f) => f.rooms.map((room) => [room.code, room.id] as const))),
    );
    return [...serverBookings, ...lectureBookings, ...heldBookings(store, "ruangan", roomIds)];
  }, [serverBookings, lectureBookings, store, buildings]);

  const statuses = new Map(
    (floor?.rooms ?? []).map((room) => [
      room.id,
      roomStatus(room, {
        bookings,
        startsAt: range?.startsAt ?? null,
        endsAt: range?.endsAt ?? null,
        category: null,
        selectedRoomId: roomId,
        canUseBookedSlot,
      }),
    ]),
  );

  // Drop the chosen room once a new date, time, or filter makes it unavailable. Not after sending:
  // the sent request now holds the room, and the result dialog still needs it.
  const selectionLost = Boolean(roomId) && !flow.result && !statuses.get(roomId)?.selectable;
  useEffect(() => {
    if (selectionLost) setValue("roomId", "");
  }, [selectionLost, setValue]);

  const selectedRoom = floor?.rooms.find((room) => room.id === roomId) ?? null;
  const approver =
    building && needsApproval
      ? crossFacultyApprover(requester.fakultasId, building)
      : null;

  const inspectedCandidate =
    floor?.rooms.find((room) => room.id === inspectedRoomId) ?? null;
  const inspectedStatus = inspectedCandidate
    ? statuses.get(inspectedCandidate.id)?.status
    : undefined;
  const inspectedRoom =
    inspectedCandidate && !statuses.get(inspectedCandidate.id)?.selectable
      ? inspectedCandidate
      : null;
  const inspectedBookings = inspectedRoom
    ? roomBookingsOnDay(inspectedRoom.id, bookings, date)
    : [];

  const selectRoom = (room: FloorPlanRoom) => {
    setInspectedRoomId(null);
    setInspectedSlot(null);
    setValue("roomId", room.id === roomId ? "" : room.id, {
      shouldValidate: Boolean(errors.roomId),
    });
  };

  const pickRoomGap = (room: FloorPlanRoom, nextStart: string, nextEnd: string) => {
    setInspectedRoomId(null);
    setInspectedSlot(null);
    if (nextStart !== startTime) {
      setValue("startTime", nextStart, { shouldValidate: Boolean(errors.startTime) });
    }
    if (nextEnd !== endTime) {
      setValue("endTime", nextEnd, { shouldValidate: Boolean(errors.endTime) });
    }
    setValue("roomId", room.id, { shouldValidate: Boolean(errors.roomId) });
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

  const buildingField = register("buildingId", {
    onChange: (event) => {
      setInspectedRoomId(null);
      setInspectedSlot(null);
      setValue("floorId", firstFloorId(buildings.find((b) => b.id === event.target.value)));
      setValue("roomId", "");
    },
  });
  const floorField = register("floorId", {
    onChange: () => {
      setInspectedRoomId(null);
      setInspectedSlot(null);
      setValue("roomId", "");
    },
  });
  const buildingOptions = buildings.map((option) => (
    <option key={option.id} value={option.id}>
      {option.name}
    </option>
  ));
  const floorOptions = building?.floors.map((option) => (
    <option key={option.id} value={option.id}>
      {option.number}
    </option>
  ));

  const dateInputProps = {
    id: "reservation-date",
    type: "date",
    min: addDaysToKey(todayKey, minDaysAhead),
    "aria-invalid": errors.date ? true : undefined,
    ...register("date"),
  } as const;

  const calendar =
    floor && floor.rooms.length > 0 ? (
      <RoomBookingCalendar
        rooms={floor.rooms}
        bookings={bookings}
        dateKey={date}
        startTime={startTime}
        endTime={endTime}
        statuses={statuses}
        selectedRoomId={roomId}
        onSelectRoom={selectRoom}
        onPickGap={pickRoomGap}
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

  const inspectedPanel = inspectedRoom && inspectedStatus && (
    <div aria-live="polite" className="flex flex-col gap-1 rounded-md border border-border bg-page p-2.5 text-[11px]">
      <p className="flex items-start justify-between gap-2">
        <span className="font-semibold">
          {inspectedRoom.code}: {ROOM_STATUS_LABEL[inspectedStatus]}
        </span>
        <button
          type="button"
          onClick={() => setInspectedRoomId(null)}
          className="-my-2 -mr-1 flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-primary underline-offset-4 hover:underline"
        >
          Tutup
        </button>
      </p>
      <p>
        Sudah dipesan pada jam yang Anda pilih ({startTime.replace(":", ".")} - {endTime.replace(":", ".")} WIB). Pilih
        jam lain atau ruangan lain.
      </p>
      {inspectedBookings.length > 0 && (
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
      )}
    </div>
  );

  const roomError = errors.roomId && (
    <p role="alert" className={ERROR}>
      {errors.roomId.message}
    </p>
  );

  const rulesSection = rules.length > 0 && (
    <section aria-labelledby="reservation-rules-title" className="flex flex-col gap-2 rounded-md bg-primary-soft p-3">
      <h2 id="reservation-rules-title" className="flex items-center gap-2 text-sm font-semibold tracking-wide">
        <Image src="/icons/admin/rules.svg" alt="" width={20} height={20} />
        Peraturan Reservasi
      </h2>
      <ol className="list-decimal pl-5 text-[11px] leading-[17px]">
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </section>
  );

  const openReview = () => void flow.openSummary([...SCHEDULE_FIELDS]);

  const submitDialog = building && selectedRoom && (
    <ReservationSubmitDialog
      open={flow.dialogOpen}
      onClose={flow.close}
      title="Detail Pemesanan"
      subject={`Reservasi ${selectedRoom.code}`}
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
      <SummaryWhen
        date={formatDateLongWIB(wibToIso(date, startTime))}
        startTime={startTime}
        endTime={endTime}
        places={[
          { iconSrc: "/icons/building-solid.svg", iconWidth: 13, iconHeight: 15, label: building.name },
          { iconSrc: "/icons/classroom.svg", label: selectedRoom.code },
        ]}
      />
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

  // Unified room reservation layout across all roles: top filters, side-by-side calendar and detail card.
  // The time comes from the slot picked on the calendar, and letter/phone/purpose live inside the submit dialog.
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => event.preventDefault()} className={`flex flex-col gap-3 ${fitClassName}`}>
        <Card as="section" aria-label="Lokasi dan tanggal" className="flex flex-wrap items-center gap-2 p-3">
          {/* Admin gedung manages one building, so there is nothing to pick; multi-building roles pick one. */}
          {buildings.length > 1 && (
            <FilterField label="Lokasi :" htmlFor="reservation-building">
              <SelectInput id="reservation-building" className={FILTER_SELECT_CLASS} {...buildingField}>
                {buildingOptions}
              </SelectInput>
            </FilterField>
          )}
          <FilterField label="Lantai" htmlFor="reservation-floor">
            <SelectInput id="reservation-floor" className={FILTER_SELECT_CLASS} {...floorField}>
              {floorOptions}
            </SelectInput>
          </FilterField>
          <FilterField label="Tanggal" htmlFor="reservation-date">
            <input {...dateInputProps} className={FILTER_INPUT_CLASS} />
          </FilterField>
          <ReviewButton onReview={openReview} className="sm:ml-auto sm:w-auto sm:px-6" />
          {minDaysAhead > 0 && (
            <p className="w-full text-[11px] text-muted">Ormawa dan UKM memesan paling cepat lusa.</p>
          )}
          {errors.date && <p className={`${ERROR} w-full`}>{errors.date.message}</p>}
        </Card>

        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Card className="flex min-h-0 flex-col gap-3 p-3">
            <ReservationSteps steps={steps} />
            {/^\d{4}-\d{2}-\d{2}$/.test(date) && (
              <p className="flex items-center gap-1.5 px-1 text-xs font-semibold">
                <MaskIcon src="/icons/calendar-outline.svg" size={14} className="text-muted" />
                <time dateTime={date}>{formatDateLongWIB(wibToIso(date, "12:00"))}</time>
              </p>
            )}
            {calendar}
            {inspectedPanel}
            {roomError}
            {(errors.startTime || errors.endTime) && (
              <p role="alert" className={ERROR}>
                {errors.startTime?.message ?? errors.endTime?.message}
              </p>
            )}
          </Card>

          <Card as="section" aria-label="Ruangan dipilih" className="flex min-h-0 flex-col gap-3 overflow-y-auto p-3">
            <RoomPreview room={selectedRoom} approver={approver} />
            <p className="text-xs">
              <span className="font-semibold">Waktu: </span>
              {selectedRoom
                ? `${startTime.replace(":", ".")} - ${endTime.replace(":", ".")} WIB`
                : "pilih slot kosong pada kalender"}
            </p>
            {rulesSection}
          </Card>
        </div>

        {submitDialog}
      </form>
      {inspectedSlot && (() => {
        const { room, booking, slot } = inspectedSlot;
        const slotRange = `${slot.start.replace(":", ".")} - ${slot.end.replace(":", ".")} WIB`;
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
          return (
            <Modal
              open
              onClose={() => setInspectedSlot(null)}
              title="Detail Jadwal Kelas"
              footer={
                <Button variant="primary" onClick={() => setInspectedSlot(null)}>
                  Tutup
                </Button>
              }
            >
              <p className="mb-3 text-xs text-muted">
                {room.code} · Slot {slot.slot} ({slotRange})
              </p>
              <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
                <dt className="text-muted">Kode Matakuliah</dt>
                <dd className="font-medium text-ink tabular-nums">{meta.courseCode}</dd>
                <dt className="text-muted">Nama Matakuliah</dt>
                <dd className="font-medium text-ink">{meta.courseName}</dd>
                <dt className="text-muted">Kode Kelas</dt>
                <dd className="font-medium text-ink">{meta.classGroup}</dd>
                <dt className="text-muted">Sesi</dt>
                <dd className="font-medium text-ink">Sesi {meta.sessionNumber}</dd>
                <dt className="text-muted">Status Kelas</dt>
                <dd className="font-medium text-ink">{meta.classTimeStatus}</dd>
                {booking.lecturerName && (
                  <>
                    <dt className="text-muted">Dosen</dt>
                    <dd className="font-medium text-ink">{booking.lecturerName}</dd>
                  </>
                )}
                <dt className="text-muted">Ruangan</dt>
                <dd className="font-medium text-ink">{room.code}</dd>
                <dt className="text-muted">Tanggal</dt>
                <dd className="font-medium text-ink">{dateLabel}</dd>
                <dt className="text-muted">Waktu Kuliah</dt>
                <dd className="font-medium text-ink tabular-nums">{bookingRange}</dd>
              </dl>
            </Modal>
          );
        }

        const bookingTitle = booking.bookerName || booking.label || "Dipesan";
        return (
          <Modal
            open
            onClose={() => setInspectedSlot(null)}
            title="Detail Pemesanan Slot"
            footer={
              <Button variant="primary" onClick={() => setInspectedSlot(null)}>
                Tutup
              </Button>
            }
          >
            <p className="mb-3 text-xs text-muted">
              {room.code} · Slot {slot.slot} ({slotRange})
            </p>
            <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
              <dt className="text-muted">Keterangan</dt>
              <dd className="font-medium text-ink">{bookingTitle}</dd>
              {booking.purpose && (
                <>
                  <dt className="text-muted">Keperluan</dt>
                  <dd className="font-medium text-ink">{booking.purpose}</dd>
                </>
              )}
              <dt className="text-muted">Ruangan</dt>
              <dd className="font-medium text-ink">{room.code}</dd>
              <dt className="text-muted">Tanggal</dt>
              <dd className="font-medium text-ink">{dateLabel}</dd>
              <dt className="text-muted">Waktu</dt>
              <dd className="font-medium text-ink tabular-nums">{bookingRange}</dd>
              <dt className="text-muted">Status</dt>
              <dd className="font-medium text-ink">Sudah dipesan</dd>
            </dl>
          </Modal>
        );
      })()}
    </FormProvider>
  );
}
