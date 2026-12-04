// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReservationRecord } from "@/types/reservation";
import type { ClassSchedule } from "@/types/schedule";
import { FloorTimeline, type TimelineRoom } from "./FloorTimeline";

// 2026-11-26 in WIB: 07:00 WIB = 00:00Z
const wib = (time: string) =>
  `2026-11-26T${String(Number(time.slice(0, 2)) - 7).padStart(2, "0")}:${time.slice(3)}:00.000Z`;

const ROOMS: TimelineRoom[] = [{ id: "room-h-5-1", code: "H.5.1", category: "kelas" }];

const SCHEDULES: ClassSchedule[] = [
  {
    id: "sia-1",
    unitName: "H.5.1",
    startsAt: wib("07:30"),
    endsAt: wib("09:30"),
    courseCode: "A11.54303",
    courseName: "Pemrograman Web",
    lecturerName: "Ir. Budi Santoso, M.T.",
    classGroup: "A11.4301",
    sessionNumber: 1,
    classTimeStatus: "Pagi",
  },
];

const RESERVATIONS: ReservationRecord[] = [
  {
    id: "res-1",
    type: "ruangan",
    status: "disetujui",
    startsAt: wib("13:00"),
    endsAt: wib("14:30"),
    bookerName: "HMTI",
    bookerEmail: "hmti@dinus.ac.id",
    unitName: "H.5.1",
    purpose: "Rapat Panitia",
    cancellationReason: null,
    rejectionReason: null,
  },
];

afterEach(cleanup);

describe("FloorTimeline", () => {
  it("renders class schedule cards with full metadata and opens detail popover via Detil button", () => {
    const onOpen = vi.fn();

    render(
      <FloorTimeline
        rooms={ROOMS}
        dateKey="2026-11-26"
        from="07:00"
        to="20:00"
        reservations={RESERVATIONS}
        schedules={SCHEDULES}
        activeKey={null}
        onOpen={onOpen}
      />,
    );

    expect(screen.getByText("A11.54303")).toBeTruthy();
    expect(screen.getByText("Pemrograman Web")).toBeTruthy();
    expect(screen.getByText("A11.4301")).toBeTruthy();
    expect(screen.getByText("Sesi 1")).toBeTruthy();
    expect(screen.getByText("Pagi")).toBeTruthy();

    const detilButton = screen.getByRole("button", { name: /H\.5\.1, Jadwal Siadin.*Pemrograman Web.*Detil/ });
    fireEvent.click(detilButton);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0][0]).toEqual({ kind: "siadin", schedule: SCHEDULES[0] });
    expect((onOpen.mock.calls[0][2] as HTMLElement).hasAttribute("data-timeline-scroller")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /H\.5\.1, reservasi.*HMTI.*Detil/ }));
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen.mock.calls[1][0]).toEqual({ kind: "reservasi", reservation: RESERVATIONS[0] });
  });
});
