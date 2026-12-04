"use client";

import { ExportMenuButton } from "@/shared/export/ExportMenuButton";
import type { UserReport } from "@/types/report";
import { buildReportExportFilename, exportReportsToExcel, exportReportsToPdf } from "./reportExport";

export interface ExportReportButtonsProps {
  reports: readonly UserReport[];
}

/** "Unduh Laporan" menu: the filtered user reports as PDF or Excel. */
export function ExportReportButtons({ reports }: ExportReportButtonsProps) {
  return (
    <ExportMenuButton
      disabled={reports.length === 0}
      onExport={async (format) => {
        const filename = buildReportExportFilename(reports, format);
        if (format === "xlsx") {
          await exportReportsToExcel(reports, filename);
        } else {
          await exportReportsToPdf(reports, filename);
        }
        return filename;
      }}
      pdfHint="Tabel laporan siap cetak"
      formatSuccessStatus={(filename) => `${reports.length} laporan diunduh (${filename}).`}
      errorMessage="Gagal mengekspor laporan. Coba lagi."
    />
  );
}
