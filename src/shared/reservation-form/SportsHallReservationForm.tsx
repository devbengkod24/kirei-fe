"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { MaskIcon } from "@/components/ui/MaskIcon";
import { FilterField } from "@/components/form/FilterField";
import { FilterSelect } from "@/components/form/FilterSelect";
import { Card } from "@/components/ui/Card";
import {
  SPORTS_HALL_BOOKING_DAYS,
  SPORTS_HALL_MAX_MINUTES,
} from "@/config/reservation";
import {
  addDaysToKey,
  formatDateLongWIB,
  toWibDateKey,
  wibToIso,
} from "@/lib/date";
import { isGorBuilding } from "@/shared/facilities/buildingKind";
import { useStoredBuildings } from "@/shared/live-data/useLiveFacilities";
import type { SportsHall, UnitBooking } from "@/types/facility";
import { toSportsHallReservationRequest } from "./createReservation";
import { BOOKING_MODES, type BookingMode } from "./bookingMode";
import { LetterPanel, ReviewButton } from "./LetterPanel";
import { PanelHeading } from "./PanelHeading";
import { ReservationSteps, STEPS_BY_TYPE } from "./ReservationSteps";
import {
  ReservationSubmitDialog,
  type ReservationLinks,
} from "./ReservationSubmitDialog";
import {
  SPORTS_HALL_RESERVATION_FIELD_MAP,
  SPORTS_HALL_SCHEDULE_FIELDS,
  createSportsHallReservationSchema,
  type SportsHallReservationInput,
  type SportsHallReservationValues,
} from "./schema";
import {
  buildSlots,
  slotStatus,
  toggleSlot,
  upcomingDays,
  type SlotSelection,
  type SlotStatus,
} from "./sportsHallSlots";
import { RequiredMark, SummaryValue, SummaryWhen } from "./summaryParts";
import { useReservationSubmit } from "./useReservationSubmit";
import {
  heldBookings,
  type ReservationOwner,
} from "@/shared/reservation-store/reservationStore";
import { useMockReservations } from "@/shared/reservation-store/useMockReservations";

export interface SportsHallReservationFormProps {
  hall: SportsHall;
  /** Optional list of selectable GOR units; when >1 is offered, renders a GOR picker. */
  halls?: SportsHall[];
  /** Unscoped forms merge newly added GOR facilities saved in Kelola Gedung live browser storage. */
  allowLiveHalls?: boolean;
  bookings: UnitBooking[];
  /** ISO 8601 server time */
  now: string;
  requester: { name: string; fakultasId?: string | null };
  /**
   * The signed-in user. When set, a sent request is kept in the demo store: waiting for approval,
   * or approved right away in a mode that needs none (Reservasi Internal).
   */
  owner?: ReservationOwner;
  /** "internal" for an admin's own booking: no letter, draft, or approval. */
  mode?: BookingMode;
  links: ReservationLinks;
}

const MAX_HOURS = SPORTS_HALL_MAX_MINUTES / 60;

const SLOT_STYLES: Record<SlotStatus | "selected", string> = {
  available: "border-border bg-surface text-ink hover:bg-secondary-soft",
  selected: "border-secondary-strong bg-secondary-strong text-on-secondary",
  booked: "border-plan-booked bg-plan-booked text-on-primary",
  past: "border-border bg-page text-muted",
};

const SLOT_LABEL: Record<SlotStatus | "selected", string> = {
  available: "Tersedia",
  selected: "Dipilih",
  booked: "Sudah dipesan",
  past: "Sudah lewat",
};

const LEGEND = [
  { status: "selected", dot: "bg-secondary-strong" },
  { status: "booked", dot: "bg-plan-booked" },
  { status: "available", dot: "border border-border bg-surface" },
  { status: "past", dot: "bg-border" },
] as const;

const ERROR = "text-[11px] text-danger";

export function SportsHallReservationForm({
  hall,
  halls: serverHalls,
  allowLiveHalls = false,
  bookings: serverBookings,
  now,
  requester,
  owner,
  mode = "request",
  links,
}: SportsHallReservationFormProps) {
  const {
    withLetter,
    withDraft,
    needsApproval,
    requesterLabel,
    submittedText,
    minDaysAhead,
  } = BOOKING_MODES[mode];
  const storedBuildings = useStoredBuildings();
  const availableHalls = useMemo(() => {
    const base = serverHalls && serverHalls.length > 0 ? serverHalls : [hall];
    if (!allowLiveHalls || !storedBuildings) return base;
    const baseIds = new Set(base.map((item) => item.id));
    const storedById = new Map(storedBuildings.map((item) => [item.id, item]));
    const updatedBase = base
      .filter((item) => storedById.get(item.id)?.isActive !== false)
      .map((item) => {
        const live = storedById.get(item.id);
        return live ? { ...item, name: live.name } : item;
      });
    const template = base[0] ?? hall;
    const addedGors: SportsHall[] = storedBuildings
      .filter(
        (item) =>
          isGorBuilding(item) &&
          item.isActive !== false &&
          !baseIds.has(item.id),
      )
      .map((item) => ({ ...template, id: item.id, name: item.name }));
    const merged = [...updatedBase, ...addedGors];
    return merged.length > 0 ? merged : base;
  }, [serverHalls, hall, allowLiveHalls, storedBuildings]);

  const [selectedHallId, setSelectedHallId] = useState<string>(
    () => availableHalls[0]?.id ?? hall.id,
  );
  const activeHall =
    availableHalls.find((item) => item.id === selectedHallId) ??
    availableHalls[0] ??
    hall;

  const nowDate = useMemo(() => new Date(now), [now]);
  const todayKey = toWibDateKey(nowDate);
  // Ormawa and UKM skip today and tomorrow; the last bookable day stays the same for everyone.
  const firstKey = addDaysToKey(todayKey, minDaysAhead);
  const days = useMemo(
    () => upcomingDays(firstKey, SPORTS_HALL_BOOKING_DAYS - minDaysAhead),
    [firstKey, minDaysAhead],
  );
  const daysPerWeek = 7;
  const totalWeeks = Math.max(1, Math.ceil(days.length / daysPerWeek));
  const [weekIndex, setWeekIndex] = useState(0);
  const activeWeekIndex = Math.min(weekIndex, totalWeeks - 1);
  const visibleDays = days.slice(
    activeWeekIndex * daysPerWeek,
    (activeWeekIndex + 1) * daysPerWeek,
  );
  const slots = useMemo(
    () =>
      buildSlots(
        activeHall.openTime,
        activeHall.closeTime,
        activeHall.slotMinutes,
      ),
    [activeHall],
  );
  const maxSlots = Math.max(
    1,
    Math.floor(SPORTS_HALL_MAX_MINUTES / activeHall.slotMinutes),
  );

  const schema = useMemo(
    () => createSportsHallReservationSchema(undefined, mode),
    [mode],
  );
  const defaults = useMemo(
    (): SportsHallReservationInput => ({
      date: firstKey,
      startTime: "",
      endTime: "",
      activity: activeHall.activities[0] ?? "",
      notes: "",
      letter: null,
      intent: "submit",
    }),
    [firstKey, activeHall.activities],
  );

  const form = useForm<
    SportsHallReservationInput,
    unknown,
    SportsHallReservationValues
  >({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onTouched",
  });
  const { register, setValue, control, formState } = form;
  const { errors } = formState;
  const [date, startTime, endTime, activity, notes, letter] = useWatch({
    control,
    name: ["date", "startTime", "endTime", "activity", "notes", "letter"],
  });

  const [selection, setSelection] = useState<SlotSelection | null>(null);
  const flow = useReservationSubmit(form, {
    defaults,
    toRequest: (values) =>
      toSportsHallReservationRequest(values, activeHall.id),
    fieldMap: SPORTS_HALL_RESERVATION_FIELD_MAP,
    onReset: () => setSelection(null),
    toDraft: (values) => ({
      unitName: activeHall.name,
      buildingName: activeHall.name,
      purpose: values.notes
        ? `${values.activity}: ${values.notes}`
        : values.activity,
      borrowerFakultasId: requester.fakultasId ?? null,
      isCrossFaculty: requester.fakultasId != null,
    }),
    owner,
    approvedOnSubmit: !needsApproval,
  });

  // Requests sent in this browser (demo store) take their slots on this specific GOR too.
  const store = useMockReservations();
  const bookings = useMemo(
    () => [
      ...serverBookings.filter((item) => item.unitId === activeHall.id),
      ...heldBookings(
        store,
        "gor",
        new Map([[activeHall.name, activeHall.id]]),
      ),
    ],
    [serverBookings, store, activeHall.name, activeHall.id],
  );
  const statuses = slots.map((slot) =>
    slotStatus(date, slot, bookings, nowDate),
  );
  const hasFreeSlot = statuses.includes("available");

  const applySelection = (next: SlotSelection | null) => {
    setSelection(next);
    const validate = {
      shouldValidate: Boolean(errors.startTime || errors.endTime),
    };
    setValue("startTime", next ? slots[next.from].start : "", validate);
    setValue("endTime", next ? slots[next.to].end : "", validate);
  };

  const chooseHall = (nextHallId: string) => {
    setSelectedHallId(nextHallId);
    applySelection(null);
    const nextHall = availableHalls.find((item) => item.id === nextHallId);
    if (nextHall && !nextHall.activities.includes(activity)) {
      setValue("activity", nextHall.activities[0] ?? "");
    }
  };

  const chooseDay = (dateKey: string) => {
    setValue("date", dateKey);
    applySelection(null);
  };

  // With more than one hall, picking the hall is part of step 1.
  const firstStep =
    availableHalls.length > 1
      ? { ...STEPS_BY_TYPE.gor[0], label: "Pilih GOR & tanggal" }
      : STEPS_BY_TYPE.gor[0];
  const steps = [firstStep, ...STEPS_BY_TYPE.gor.slice(1, withLetter ? 4 : 3)];

  const isSelected = (index: number) =>
    selection !== null && index >= selection.from && index <= selection.to;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => event.preventDefault()}
        className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-stretch"
      >
        {/* Steps and hall span both columns; the calendar and the details form sit side by side below them. */}
        <div className="flex min-w-0 flex-col gap-3 lg:contents">
          <Card className="p-4 lg:col-span-2 lg:row-start-1">
            <ReservationSteps steps={steps} />
          </Card>

          {/* Step 1 starts here: which hall, then the day strip below. */}
          <div className="lg:col-span-2 lg:row-start-2">
            {availableHalls.length > 1 ? (
              <FilterField
                label="Lokasi GOR"
                htmlFor="reservation-gor"
                icon="/icons/map-pin.svg"
                variant="card"
              >
                <FilterSelect
                  id="reservation-gor"
                  value={activeHall.id}
                  options={availableHalls.map((item) => ({
                    value: item.id,
                    label: item.name,
                  }))}
                  onChange={chooseHall}
                />
              </FilterField>
            ) : (
              <p className="flex min-h-12 items-center gap-2.5 rounded-2xl bg-surface px-4 text-sm font-medium shadow-card">
                <MaskIcon
                  src="/icons/map-pin.svg"
                  size={18}
                  className="shrink-0 text-secondary-ink"
                />
                <span className="sr-only">Lokasi GOR: </span>
                {activeHall.name}
              </p>
            )}
          </div>

          <Card className="flex flex-col gap-3 p-4 lg:col-start-1 lg:row-start-3">
            <fieldset>
              <legend className="sr-only">Tanggal reservasi</legend>
              <div className="flex items-center gap-1.5 sm:gap-2 lg:px-8">
                <button
                  type="button"
                  aria-label="Minggu sebelumnya"
                  disabled={activeWeekIndex === 0}
                  onClick={() =>
                    setWeekIndex((current) => Math.max(0, current - 1))
                  }
                  className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-ink transition-colors hover:bg-secondary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span
                    aria-hidden="true"
                    className="text-lg font-bold leading-none"
                  >
                    &lsaquo;
                  </span>
                </button>
                <div className="grid min-w-0 flex-1 grid-cols-7 gap-1 sm:gap-2">
                  {visibleDays.map((day) => {
                    const active = day.dateKey === date;
                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        aria-pressed={active}
                        aria-label={formatDateLongWIB(
                          wibToIso(day.dateKey, "12:00"),
                        )}
                        onClick={() => chooseDay(day.dateKey)}
                        className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-xl py-2 ${
                          active
                            ? "bg-secondary-strong font-semibold text-on-secondary shadow-segment"
                            : "text-ink hover:bg-secondary-soft"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-semibold uppercase ${active ? "" : "text-muted"}`}
                        >
                          {day.weekday}
                        </span>
                        <span className="text-base leading-7 font-extrabold sm:text-xl">
                          {day.day}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  aria-label="Minggu berikutnya"
                  disabled={activeWeekIndex >= totalWeeks - 1}
                  onClick={() =>
                    setWeekIndex((current) =>
                      Math.min(totalWeeks - 1, current + 1),
                    )
                  }
                  className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-ink transition-colors hover:bg-secondary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span
                    aria-hidden="true"
                    className="text-lg font-bold leading-none"
                  >
                    &rsaquo;
                  </span>
                </button>
              </div>
            </fieldset>

            <fieldset aria-describedby="slot-legend">
              <legend className="sr-only">
                Jam reservasi pada {formatDateLongWIB(wibToIso(date, "12:00"))}
              </legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                {slots.map((slot, index) => {
                  const state = isSelected(index)
                    ? "selected"
                    : statuses[index];
                  return (
                    <button
                      key={slot.start}
                      type="button"
                      disabled={statuses[index] !== "available"}
                      aria-pressed={state === "selected"}
                      aria-label={`${slot.start.replace(":", ".")} sampai ${slot.end.replace(":", ".")}, ${SLOT_LABEL[state]}`}
                      onClick={() =>
                        applySelection(
                          toggleSlot(selection, index, statuses, maxSlots),
                        )
                      }
                      className={`relative flex min-h-14 items-start overflow-hidden rounded-xl border p-4 text-left text-sm font-bold tabular-nums transition-colors disabled:cursor-not-allowed sm:min-h-20 lg:min-h-[6.5rem] lg:p-6 ${SLOT_STYLES[state]}`}
                    >
                      {slot.start.replace(":", ".")} -{" "}
                      {slot.end.replace(":", ".")}
                      {state === "selected" && (
                        <Image
                          src="/icons/slot-check.svg"
                          alt=""
                          width={75}
                          height={75}
                          className="pointer-events-none absolute right-[-10px] bottom-[-12px] size-16 lg:size-[75px]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <ul
              id="slot-legend"
              className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]"
            >
              {LEGEND.map((item) => (
                <li key={item.status} className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-3 rounded-full ${item.dot}`}
                  />
                  {SLOT_LABEL[item.status]}
                </li>
              ))}
            </ul>
            {!hasFreeSlot && (
              <p className="text-[11px] text-muted">
                Tidak ada jam yang tersedia pada tanggal ini. Pilih tanggal
                lain.
              </p>
            )}
            {(errors.startTime || errors.endTime) && (
              <p role="alert" className={ERROR}>
                {errors.startTime?.message ?? errors.endTime?.message}
              </p>
            )}
            {selection ? (
              <p aria-live="polite" className="text-xs text-primary">
                Dipilih: {startTime.replace(":", ".")} -{" "}
                {endTime.replace(":", ".")} WIB.{" "}
                {selection.to - selection.from + 1 >= maxSlots
                  ? `Sudah mencapai batas ${MAX_HOURS} jam. Klik ujung pilihan untuk mengurangi.`
                  : "Klik jam di sebelahnya untuk menambah, atau ujung pilihan untuk mengurangi."}
              </p>
            ) : (
              <p className="text-[11px] text-muted">
                Reservasi untuk satu lapangan penuh, maksimal {MAX_HOURS} jam,
                paling lambat {SPORTS_HALL_BOOKING_DAYS} hari ke depan.
              </p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-2 lg:col-start-2 lg:row-start-3 lg:[&>*:last-child]:mt-auto">
          <Card
            as="section"
            aria-labelledby="panel-borrower"
            className="flex flex-col gap-2 p-3"
          >
            <PanelHeading
              id="panel-borrower"
              iconSrc="/icons/person-circle.svg"
              iconWidth={17}
              iconHeight={17}
            >
              Nama {requesterLabel}
            </PanelHeading>
            <p className="flex min-h-10 items-center justify-center rounded-xl border border-border px-2 text-xs">
              {requester.name}
            </p>
          </Card>

          <Card
            as="section"
            aria-labelledby="panel-activity"
            className="flex flex-col gap-3 p-3"
          >
            <PanelHeading
              id="panel-activity"
              iconSrc="/icons/running.svg"
              iconWidth={10}
              iconHeight={13}
            >
              Jenis Kegiatan
            </PanelHeading>
            <div className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-2.5">
              <label
                htmlFor="reservation-activity"
                className="shrink-0 text-xs"
              >
                Kegiatan
                <RequiredMark /> :
              </label>
              <div className="relative flex-1">
                <select
                  id="reservation-activity"
                  aria-invalid={errors.activity ? true : undefined}
                  className="min-h-11 w-full min-w-0 appearance-none rounded-xl bg-primary-soft py-1 pr-7 pl-2 text-center text-[11px] font-medium text-primary hover:bg-primary-tint lg:min-h-8"
                  {...register("activity")}
                >
                  {activeHall.activities.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <Image
                  src="/icons/caret-down.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2"
                />
              </div>
            </div>
            {errors.activity && (
              <p className={ERROR}>{errors.activity.message}</p>
            )}
          </Card>

          <Card
            as="section"
            aria-labelledby="panel-notes"
            className="flex flex-col gap-3 p-3"
          >
            <PanelHeading
              id="panel-notes"
              iconSrc="/icons/notes.svg"
              iconWidth={11}
              iconHeight={12}
            >
              <label htmlFor="reservation-notes">Keterangan</label>
            </PanelHeading>
            <textarea
              id="reservation-notes"
              rows={4}
              placeholder="Opsional, mis. jumlah pemain atau nama acara"
              aria-invalid={errors.notes ? true : undefined}
              className="max-h-40 min-h-24 w-full resize-y rounded-xl border border-border px-2 py-1.5 text-xs aria-invalid:border-danger-strong"
              {...register("notes")}
            />
            {errors.notes && <p className={ERROR}>{errors.notes.message}</p>}
          </Card>

          {withLetter ? (
            <LetterPanel
              file={letter ?? null}
              onChange={(file) =>
                setValue("letter", file, { shouldValidate: true })
              }
              error={errors.letter?.message}
              onReview={() =>
                void flow.openSummary([...SPORTS_HALL_SCHEDULE_FIELDS])
              }
            />
          ) : (
            <ReviewButton
              onReview={() =>
                void flow.openSummary([...SPORTS_HALL_SCHEDULE_FIELDS])
              }
            />
          )}
        </div>

        {selection && (
          <ReservationSubmitDialog
            open={flow.dialogOpen}
            onClose={flow.close}
            title="Detail Pemesanan"
            subject={`Reservasi ${activeHall.name}`}
            approver={null}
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
            <SummaryWhen
              date={formatDateLongWIB(wibToIso(date, startTime))}
              startTime={startTime}
              endTime={endTime}
              places={[
                {
                  iconSrc: "/icons/building-solid.svg",
                  iconWidth: 13,
                  iconHeight: 15,
                  label: activeHall.name,
                },
              ]}
            />
            <SummaryValue label="Jenis Kegiatan">{activity}</SummaryValue>
            {notes.trim() && (
              <SummaryValue label="Keterangan">{notes}</SummaryValue>
            )}
          </ReservationSubmitDialog>
        )}
      </form>
    </FormProvider>
  );
}
