// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Vehicle } from "@/types/facility";
import { VehicleReservationForm } from "./VehicleReservationForm";

const UNSORTED_VEHICLES: Vehicle[] = [
  { id: "vehicle-bus", name: "Bus Udinus", capacity: 40, unitCount: 2, isActive: true, minPassengers: 20 },
  { id: "vehicle-elf", name: "Isuzu Elf", capacity: 19, unitCount: 1, isActive: true },
  { id: "vehicle-innova", name: "Toyota Innova", capacity: 7, unitCount: 2, isActive: true },
  { id: "vehicle-hiace", name: "Toyota Hiace", capacity: 15, unitCount: 3, isActive: true },
];

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe("VehicleReservationForm", () => {
  it("renders vehicle cards ordered strictly by ascending capacity", () => {
    render(
      <VehicleReservationForm
        now="2026-04-20T00:00:00Z"
        vehicles={UNSORTED_VEHICLES}
        bookings={[]}
        requester={{ name: "BEM KM Udinus" }}
        links={{ history: "/ormawa/reservasi" }}
      />,
    );

    const orderedIds = () =>
      screen.getAllByRole("radio").filter((input) =>
        (input as HTMLInputElement).name === "vehicleId",
      ).map((input) => (input as HTMLInputElement).value);

    expect(orderedIds()).toEqual([
      "vehicle-innova",
      "vehicle-hiace",
      "vehicle-elf",
      "vehicle-bus",
    ]);

    expect(screen.getByText("Kapasitas 7 kursi")).toBeTruthy();
    expect(screen.getByText("Kapasitas 15 kursi")).toBeTruthy();
    expect(screen.getByText("Kapasitas 19 kursi")).toBeTruthy();
    expect(screen.getByText("Kapasitas 40 kursi · min. 20 orang")).toBeTruthy();

    // Even when participant count makes smaller vehicles insufficient/short, card display remains smallest-to-largest.
    const participantsInput = screen.getByRole("spinbutton", { name: /Jumlah peserta/i });
    fireEvent.change(participantsInput, { target: { value: "25" } });

    expect(orderedIds()).toEqual([
      "vehicle-innova",
      "vehicle-hiace",
      "vehicle-elf",
      "vehicle-bus",
    ]);
  });
});
