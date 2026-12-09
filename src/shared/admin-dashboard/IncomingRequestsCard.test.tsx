// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildFacilityRequestsMock, buildReservationsMock } from "@/mocks/reservations";
import { RESERVATION_TYPES } from "@/types/reservation";
import { IncomingRequestsCard } from "./IncomingRequestsCard";

const NOW = new Date("2026-12-08T03:00:00.000Z");
const PENDING = [...buildReservationsMock(NOW), ...buildFacilityRequestsMock(NOW)].filter(
  (request) => request.status === "menunggu_persetujuan",
);
const HREFS = { ruangan: "/r", kendaraan: "/k", gor: "/g" };

afterEach(cleanup);

function renderCard() {
  render(
    <IncomingRequestsCard
      requests={PENDING}
      allHref="/semua"
      hrefByType={HREFS}
      types={RESERVATION_TYPES}
      showType
      note="Ruangan: FIK · GOR & kendaraan: semua"
    />,
  );
  return screen.getByRole("group", { name: "Tampilkan permohonan untuk" });
}

describe("IncomingRequestsCard type switch", () => {
  it("starts on Semua with the Tipe column, the note, and the given link", () => {
    renderCard();
    expect((screen.getByRole("radio", { name: "Semua" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("columnheader", { name: "Tipe" })).toBeTruthy();
    expect(screen.getByText("Ruangan: FIK · GOR & kendaraan: semua")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Tinjau semua/ }).getAttribute("href")).toBe("/semua");
  });

  it("narrows to one type, drops the Tipe column and the note, and links to that type", () => {
    const group = renderCard();
    fireEvent.click(within(group).getByRole("radio", { name: "GOR" }));

    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    const gorCount = PENDING.filter((request) => request.type === "gor").length;
    expect(rows).toHaveLength(Math.min(gorCount, 4));
    expect(screen.queryByRole("columnheader", { name: "Tipe" })).toBeNull();
    expect(screen.queryByText("Ruangan: FIK · GOR & kendaraan: semua")).toBeNull();
    expect(screen.getByRole("link", { name: /Tinjau semua/ }).getAttribute("href")).toBe("/g");
  });

  it("has no switch for a single-type card", () => {
    render(<IncomingRequestsCard requests={PENDING} allHref="/semua" types={["ruangan"]} />);
    expect(screen.queryByRole("group", { name: "Tampilkan permohonan untuk" })).toBeNull();
  });
});
