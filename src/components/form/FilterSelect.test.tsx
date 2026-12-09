// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FilterSelect } from "./FilterSelect";

const OPTIONS = [
  { value: "h", label: "Gedung H" },
  { value: "d", label: "Gedung D" },
  { value: "e", label: "Gedung E" },
];

function Harness({ onChange = () => {} }: { onChange?: (value: string) => void }) {
  const [value, setValue] = useState("h");
  return (
    <>
      <label htmlFor="lokasi">Lokasi</label>
      <FilterSelect
        id="lokasi"
        value={value}
        options={OPTIONS}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type="button">Di luar</button>
    </>
  );
}

afterEach(cleanup);

describe("FilterSelect", () => {
  it("is a combobox named by its label, showing the picked option", () => {
    render(<Harness />);
    const combo = screen.getByRole("combobox", { name: "Lokasi" });
    expect(combo.textContent).toContain("Gedung H");
    expect(combo.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("opens on click, marks the picked option, and picks another", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Lokasi" }));
    expect(screen.getByRole("option", { name: "Gedung H" }).getAttribute("aria-selected")).toBe("true");

    fireEvent.click(screen.getByRole("option", { name: "Gedung D" }));
    expect(onChange).toHaveBeenCalledWith("d");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Lokasi" }).textContent).toContain("Gedung D");
  });

  it("does not call onChange when the picked option is chosen again", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Lokasi" }));
    fireEvent.click(screen.getByRole("option", { name: "Gedung H" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("works from the keyboard: arrows move, Enter picks, Escape closes, a letter jumps", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const combo = screen.getByRole("combobox", { name: "Lokasi" });

    fireEvent.keyDown(combo, { key: "ArrowDown" });
    expect(combo.getAttribute("aria-expanded")).toBe("true");
    expect(combo.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Gedung H" }).id);

    fireEvent.keyDown(combo, { key: "ArrowDown" });
    expect(combo.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Gedung D" }).id);
    fireEvent.keyDown(combo, { key: "End" });
    expect(combo.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Gedung E" }).id);
    fireEvent.keyDown(combo, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith("e");
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.keyDown(combo, { key: "Enter" });
    fireEvent.keyDown(combo, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.keyDown(combo, { key: " " });
    fireEvent.keyDown(combo, { key: "g" });
    expect(combo.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Gedung H" }).id);
  });

  it("closes on a pointer press outside", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("combobox", { name: "Lokasi" }));
    fireEvent.pointerDown(screen.getByRole("button", { name: "Di luar" }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
