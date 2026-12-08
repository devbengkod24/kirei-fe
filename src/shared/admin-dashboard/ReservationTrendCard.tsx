"use client";

import { useState } from "react";
import { LineChart } from "@/components/charts/LineChart";
import { Card } from "@/components/ui/Card";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { RESERVATION_TYPES, type ReservationType } from "@/types/reservation";

export interface WeeklyCounts {
  succeeded: number[];
  cancelled: number[];
}

type TrendView = ReservationType | "semua";

export interface ReservationTrendCardProps {
  labels: string[];
  byType: Record<ReservationType, WeeklyCounts>;
  /** Types in scope; when more than one is passed, renders a "Semua" + per-type switcher. */
  types?: ReservationType[];
  /** Faculty short name when Admin Universitas filters rooms. */
  fakultasLabel?: string | null;
  /** Building/GOR scope description for building admins, e.g. "Gedung H" or "GOR Udinus". */
  scopeLabel?: string | null;
  className?: string;
}

const sum = (rows: number[][]) => rows[0].map((_, index) => rows.reduce((total, row) => total + row[index], 0));

/**
 * Shared weekly reservation trend chart used on both Admin Gedung and Admin Universitas dashboards.
 */
export function ReservationTrendCard({
  labels,
  byType,
  types = [...RESERVATION_TYPES],
  fakultasLabel = null,
  scopeLabel = null,
  className = "",
}: ReservationTrendCardProps) {
  const initialView: TrendView = types.length === 1 ? types[0] : "semua";
  const [view, setView] = useState<TrendView>(initialView);
  const effectiveView = types.length === 1 ? types[0] : view;
  const views: TrendView[] = types.length > 1 ? ["semua", ...types] : types;

  const counts =
    effectiveView === "semua"
      ? {
          succeeded: sum(types.map((type) => byType[type].succeeded)),
          cancelled: sum(types.map((type) => byType[type].cancelled)),
        }
      : byType[effectiveView];

  const subject = effectiveView === "semua" ? "semua tipe" : RESERVATION_TYPE_LABEL[effectiveView];
  const roomScope = fakultasLabel && (effectiveView === "semua" || effectiveView === "ruangan") ? ` (ruangan: ${fakultasLabel})` : "";
  const buildingNote = scopeLabel ? ` · ${scopeLabel}` : "";

  return (
    <Card as="section" aria-labelledby="reservation-trend-title" className={`flex flex-col gap-2 p-3 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="reservation-trend-title" className="text-sm font-medium">
            Distribusi Reservasi
          </h2>
          <p className="text-xs text-muted">
            Reservasi berhasil dan dibatalkan per minggu bulan ini, {subject}
            {roomScope}
            {buildingNote}
          </p>
        </div>
        {views.length > 1 && (
          <fieldset>
            <legend className="sr-only">Tampilkan grafik untuk</legend>
            <div className="flex flex-wrap gap-1">
              {views.map((option) => (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center rounded-md px-3 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-focus ${
                    effectiveView === option ? "bg-primary-soft font-semibold text-primary" : "bg-page text-ink hover:bg-primary-soft"
                  }`}
                >
                  <input
                    type="radio"
                    name="trend-view"
                    checked={effectiveView === option}
                    onChange={() => setView(option)}
                    className="sr-only"
                  />
                  {option === "semua" ? "Semua" : RESERVATION_TYPE_LABEL[option]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      <LineChart
        caption={`Jumlah reservasi berhasil dan dibatalkan per minggu bulan ini, ${subject}${roomScope}${buildingNote}`}
        labels={labels}
        series={[
          { name: "Reservasi Berhasil", color: "var(--color-info)", values: counts.succeeded },
          { name: "Reservasi Dibatalkan", color: "var(--color-danger-strong)", values: counts.cancelled },
        ]}
      />
    </Card>
  );
}
