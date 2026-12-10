// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatePicker } from "./DatePicker";
import { FilterDatePicker } from "./FilterDatePicker";

afterEach(cleanup);

function Harness({ initial = "2026-12-09", min, onChange = () => {} }: { initial?: string; min?: string; onChange?: (v: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <label htmlFor="tanggal">Tanggal</label>
      <FilterDatePicker
        id="tanggal"
        value={value}
        min={min}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type="button">Di luar</button>
    </>
  );
}

const day = (name: string) => screen.getByRole("button", { name });

describe("DatePicker", () => {
  it("shows the picked day on a button named by its label", () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Tanggal" });
    expect(trigger.textContent).toContain("Rabu, 9 Des 2026");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens on the picked month, marks the picked day, and picks another", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading").textContent).toBe("Desember 2026");
    expect(day("Rabu, 9 Desember 2026").getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(day("Jumat, 11 Desember 2026"));
    expect(onChange).toHaveBeenCalledWith("2026-12-11");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Tanggal" }).textContent).toContain("Jumat, 11 Des 2026");
  });

  it("starts weeks on Monday", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    const headers = screen.getAllByRole("columnheader").map((cell) => cell.textContent);
    expect(headers).toEqual(["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]);
  });

  it("moves with the month buttons and the keyboard", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    fireEvent.click(screen.getByRole("button", { name: "Bulan berikutnya" }));
    expect(screen.getByRole("dialog").querySelector("h2")?.textContent).toBe("Januari 2027");
    fireEvent.click(screen.getByRole("button", { name: "Bulan sebelumnya" }));

    const grid = screen.getByRole("grid");
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-day")).toBe("2026-12-17");
    fireEvent.keyDown(grid, { key: "Home" });
    expect(document.activeElement?.getAttribute("data-day")).toBe("2026-12-14");
    fireEvent.keyDown(grid, { key: "PageDown" });
    expect(document.activeElement?.getAttribute("data-day")).toBe("2027-01-14");

    fireEvent.click(document.activeElement as HTMLElement);
    expect(onChange).toHaveBeenCalledWith("2027-01-14");
  });

  it("keeps days before min unpickable and its earlier months closed", () => {
    const onChange = vi.fn();
    render(<Harness min="2026-12-09" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    const before = day("Selasa, 8 Desember 2026");
    expect(before.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(before);
    expect(onChange).not.toHaveBeenCalled();
    expect((screen.getByRole("button", { name: "Bulan sebelumnya" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("closes on Escape and on a press outside", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    fireEvent.keyDown(screen.getByRole("grid"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tanggal" }));

    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    fireEvent.pointerDown(screen.getByRole("button", { name: "Di luar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a placeholder when empty and links its error text in the field variant", () => {
    render(
      <>
        <label htmlFor="mulai">Mulai</label>
        <DatePicker id="mulai" value="" onChange={() => {}} invalid describedBy="mulai-error" />
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Mulai" });
    expect(trigger.textContent).toContain("Pilih tanggal");
    expect(trigger.getAttribute("aria-describedby")).toBe("mulai-error");
    expect(trigger.className).toContain("border");
  });
});
