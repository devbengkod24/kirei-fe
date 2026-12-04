// TODO: kirei-api: Ekspor Excel dan PDF saat ini dijalankan di client karena endpoint ekspor backend
// belum tersedia di src/lib/api. Jika endpoint ekspor backend sudah tersedia, ganti modul ini dengan
// unduhan dari API dan hapus dependency exceljs, jspdf, serta jspdf-autotable dari package.json.

import { toWibDateKey } from "@/lib/date";

export interface ExportColumn {
  key: string;
  header: string;
}

export type ExportRow = Record<string, string>;

/** Formats sorted WIB YYYY-MM-DD keys into a single date or `from_sd_to` filename segment. */
export function buildDateRangePart(keys: readonly string[], fallbackNow: Date = new Date()): string {
  if (keys.length === 0) return toWibDateKey(fallbackNow);
  const sorted = [...keys].sort();
  const from = sorted[0];
  const to = sorted[sorted.length - 1];
  return from === to ? from : `${from}_sd_${to}`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Client-side Excel (.xlsx) generator using exceljs. */
export async function exportRowsToExcel(options: {
  title: string;
  filename: string;
  sheetName?: string;
  columns: readonly ExportColumn[];
  rows: readonly ExportRow[];
}): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(options.sheetName ?? "Riwayat Reservasi");

  const titleRow = sheet.addRow([options.title]);
  titleRow.font = { bold: true, size: 13 };
  sheet.addRow([]);

  const headerRow = sheet.addRow(options.columns.map((column) => column.header));
  headerRow.font = { bold: true };

  for (const row of options.rows) {
    sheet.addRow(options.columns.map((column) => row[column.key] ?? "-"));
  }

  options.columns.forEach((column, index) => {
    const maxLen = Math.max(
      column.header.length,
      ...options.rows.map((row) => (row[column.key] ?? "").length),
    );
    sheet.getColumn(index + 1).width = Math.min(Math.max(maxLen + 4, 14), 45);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, options.filename);
}

/** Client-side PDF generator using jspdf + jspdf-autotable. */
export async function exportRowsToPdf(options: {
  title: string;
  filename: string;
  columns: readonly ExportColumn[];
  rows: readonly ExportRow[];
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFontSize(13);
  doc.text(options.title, 14, 15);

  autoTable(doc, {
    startY: 22,
    head: [options.columns.map((column) => column.header)],
    body: options.rows.map((row) => options.columns.map((column) => row[column.key] ?? "-")),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  doc.save(options.filename);
}
