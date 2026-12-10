// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { SelectInput } from "./SelectInput";

afterEach(cleanup);

function RegisteredSelect({ onSubmit }: { onSubmit: (values: { role: string }) => void }) {
  const form = useForm({ defaultValues: { role: "sopir" } });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <label htmlFor="role">Peran</label>
      <SelectInput id="role" {...form.register("role")}>
        <option value="sopir">Sopir</option>
        <option value="kernet">Kernet</option>
        <option value="mekanik" disabled>
          Mekanik
        </option>
      </SelectInput>
      <button type="submit">Simpan</button>
    </form>
  );
}

describe("SelectInput", () => {
  it("shows the registered value and names the trigger from the label", () => {
    render(<RegisteredSelect onSubmit={() => {}} />);
    const trigger = screen.getByRole("combobox", { name: "Peran" });
    expect(trigger.textContent).toContain("Sopir");
  });

  it("writes a picked option back to react-hook-form", async () => {
    const onSubmit = vi.fn();
    render(<RegisteredSelect onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Peran" }));
    fireEvent.click(screen.getByRole("option", { name: "Kernet" }));
    expect(screen.getByRole("combobox", { name: "Peran" }).textContent).toContain("Kernet");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ role: "kernet" });
  });

  it("ignores a disabled option", () => {
    render(<RegisteredSelect onSubmit={() => {}} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Peran" }));
    fireEvent.click(screen.getByRole("option", { name: "Mekanik" }));
    expect(screen.getByRole("combobox", { name: "Peran" }).textContent).toContain("Sopir");
  });

  it("calls onChange with the new value for a controlled select", () => {
    const onChange = vi.fn();
    render(
      <>
        <label htmlFor="size">Per halaman</label>
        <SelectInput id="size" compact value={10} onChange={(event) => onChange(event.target.value)}>
          <option value={10}>10</option>
          <option value={25}>25</option>
        </SelectInput>
      </>,
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Per halaman" }));
    fireEvent.click(screen.getByRole("option", { name: "25" }));
    expect(onChange).toHaveBeenCalledWith("25");
  });
});
