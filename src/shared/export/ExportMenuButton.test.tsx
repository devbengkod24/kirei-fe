// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportMenuButton } from "./ExportMenuButton";

afterEach(cleanup);

describe("ExportMenuButton", () => {
  it("disables the menu trigger when disabled is true", () => {
    render(
      <ExportMenuButton
        disabled
        onExport={vi.fn()}
        pdfHint="Tabel siap cetak"
        formatSuccessStatus={(filename) => filename}
        errorMessage="Gagal mengekspor."
      />,
    );

    const button = screen.getByRole("button", { name: "Unduh Laporan" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("exports PDF, calls onExport with pdf, and updates the sr-only status", async () => {
    const onExport = vi.fn().mockResolvedValue("riwayat-2026-11-01.pdf");
    render(
      <ExportMenuButton
        disabled={false}
        onExport={onExport}
        pdfHint="Tabel riwayat siap cetak"
        formatSuccessStatus={(filename) => `5 baris diunduh (${filename}).`}
        errorMessage="Gagal mengekspor."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Unduh Laporan" }));
    fireEvent.click(screen.getByRole("button", { name: /Unduh PDF/ }));

    expect(onExport).toHaveBeenCalledWith("pdf");
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("5 baris diunduh (riwayat-2026-11-01.pdf).");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("exports Excel using excelHint and passes xlsx to onExport", async () => {
    const onExport = vi.fn().mockResolvedValue("laporan-2026-11-26.xlsx");
    render(
      <ExportMenuButton
        disabled={false}
        onExport={onExport}
        pdfHint="Tabel laporan siap cetak"
        excelHint="Format spreadsheet"
        formatSuccessStatus={(filename) => `3 laporan diunduh (${filename}).`}
        errorMessage="Gagal mengekspor."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Unduh Laporan" }));
    const excelOption = screen.getByRole("button", { name: /Unduh Excel/ });
    expect(excelOption.textContent).toContain("Format spreadsheet");
    fireEvent.click(excelOption);

    expect(onExport).toHaveBeenCalledWith("xlsx");
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("3 laporan diunduh (laporan-2026-11-26.xlsx).");
    });
  });

  it("shows an alert error when onExport rejects", async () => {
    const onExport = vi.fn().mockRejectedValue(new Error("export failed"));
    render(
      <ExportMenuButton
        disabled={false}
        onExport={onExport}
        pdfHint="Tabel siap cetak"
        formatSuccessStatus={(filename) => filename}
        errorMessage="Gagal mengekspor laporan. Coba lagi."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Unduh Laporan" }));
    fireEvent.click(screen.getByRole("button", { name: /Unduh PDF/ }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toBe("Gagal mengekspor laporan. Coba lagi.");
    });
  });
});
