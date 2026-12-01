"use client";

import { ExportMenuButton } from "@/shared/export/ExportMenuButton";
import type { ExportColumn, ExportRow } from "@/shared/export/tabularExport";
import type { ReservationType } from "@/types/reservation";
import { buildHistoryExportFilename, exportRowsToExcel, exportRowsToPdf } from "./historyExport";

export interface ExportHistoryButtonsProps {
  tipe: ReservationType;
  title: string;
  columns: readonly ExportColumn[];
  rows: readonly ExportRow[];
  dateItems: readonly { startsAt: string; endsAt: string }[];
}

/** "Unduh Laporan" menu (PDF or Excel) for filtered reservation history lists, like Laporan Pengguna. */
export function ExportHistoryButtons({ tipe, title, columns, rows, dateItems }: ExportHistoryButtonsProps) {
  return (
    <ExportMenuButton
      disabled={rows.length === 0}
      onExport={async (format) => {
        const filename = buildHistoryExportFilename(tipe, dateItems, format);
        if (format === "xlsx") {
          await exportRowsToExcel({ title, filename, columns, rows });
        } else {
          await exportRowsToPdf({ title, filename, columns, rows });
        }
        return filename;
      }}
      pdfHint="Tabel riwayat siap cetak"
      formatSuccessStatus={(filename) => `${rows.length} baris riwayat diunduh (${filename}).`}
      errorMessage="Gagal mengekspor riwayat. Coba lagi."
    />
  );
}
