"use client";

import { useState } from "react";
import { MenuButton } from "@/components/ui/MenuButton";

export type ExportFormat = "xlsx" | "pdf";

export interface ExportMenuButtonProps {
  disabled: boolean;
  onExport: (format: ExportFormat) => Promise<string>;
  pdfHint: string;
  excelHint?: string;
  formatSuccessStatus: (filename: string) => string;
  errorMessage: string;
}

/** Shared "Unduh Laporan" dropdown (PDF / Excel) with busy, sr-only status, and alert error states. */
export function ExportMenuButton({
  disabled,
  onExport,
  pdfHint,
  excelHint = "Berkas .xlsx untuk diolah lagi",
  formatSuccessStatus,
  errorMessage,
}: ExportMenuButtonProps) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const handleExport = async (format: ExportFormat) => {
    if (disabled || busy !== null) return;
    setBusy(format);
    setError("");
    setStatus("");
    try {
      const filename = await onExport(format);
      setStatus(formatSuccessStatus(filename));
    } catch {
      setError(errorMessage);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <MenuButton
        label={busy === "pdf" ? "Menyiapkan PDF..." : busy === "xlsx" ? "Menyiapkan Excel..." : "Unduh Laporan"}
        menuLabel="Pilih format unduhan laporan"
        disabled={disabled || busy !== null}
        options={[
          { key: "pdf", label: "Unduh PDF", hint: pdfHint, onSelect: () => void handleExport("pdf") },
          { key: "xlsx", label: "Unduh Excel", hint: excelHint, onSelect: () => void handleExport("xlsx") },
        ]}
      />
      {status && (
        <p role="status" className="sr-only">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
