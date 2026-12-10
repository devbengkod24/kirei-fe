"use client";

import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { formatTimeWIB } from "@/lib/date";
import { ReservationStatusBadge } from "@/shared/reservation/ReservationStatusBadge";
import { isWholeDayType } from "@/shared/reservation/reservationTime";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import { rowsOfView, TypeViewSwitch, useTypeView } from "./TypeViewSwitch";

export interface TodayReservationsCardProps {
  reservations: ReservationRequest[];
  allHref: string;
  /** Adds a Tipe column, for a dashboard that mixes rooms, GOR, and vehicles. */
  showType?: boolean;
  /** With two or more types, a switch narrows the card to one type; the Tipe column then shows only under Semua. */
  types?: readonly ReservationType[];
  /** Where the "see all" link goes while one type is picked; `allHref` serves Semua. */
  hrefByType?: Partial<Record<ReservationType, string>>;
  /** One line under the title saying what the rows cover, e.g. when a filter narrows only some types. */
  note?: string;
  className?: string;
}

export function TodayReservationsCard({ reservations, allHref, showType = false, types, hrefByType, note, className = "" }: TodayReservationsCardProps) {
  const { view, setView, switchable } = useTypeView(types);
  const rows = rowsOfView(reservations, view);
  const withType = switchable ? view === "semua" : showType;
  const unitLabel = view === "ruangan" ? "Ruangan" : withType || switchable ? "Unit" : "Ruangan";
  const href = (view !== "semua" && hrefByType?.[view]) || allHref;

  return (
    <Card as="section" aria-labelledby="today-reservations-title" className={`flex flex-col gap-3 p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Image src="/icons/reservation.svg" alt="" width={20} height={20} />
          <h2 id="today-reservations-title" className="text-base font-semibold sm:text-lg">
            Reservasi Hari Ini
          </h2>
        </div>
        <Link
          href={href}
          className="-my-3 inline-flex min-h-11 items-center gap-1.5 text-[11px] text-primary underline-offset-4 hover:underline"
        >
          Lihat semua
          <Image src="/icons/chevron-right-all.svg" alt="" width={4} height={6} />
        </Link>
      </div>
      {switchable && types && (
        <TypeViewSwitch name="today-view" label="Tampilkan reservasi hari ini untuk" types={types} value={view} onChange={setView} />
      )}
      {note && view === "semua" && <p className="-mt-1 text-xs text-muted">{note}</p>}

      {rows.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted">Belum ada reservasi yang disetujui untuk hari ini.</p>
      ) : (
        <>
          <table className={`hidden ${TABLE} text-left sm:table`}>
            <caption className="sr-only">Reservasi hari ini</caption>
            <thead>
              <tr className={TABLE_ROW}>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Pemesan</th>
                {withType && <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Tipe</th>}
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>{unitLabel}</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Keperluan</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-center`}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((reservation) => (
                <tr key={reservation.id} className={`${TABLE_ROW} last:border-b-0`}>
                  <td className={`${TABLE_CELL} max-w-[180px] truncate`} title={reservation.borrowerName}>
                    {reservation.borrowerName}
                  </td>
                  {withType && <td className={`${TABLE_CELL} whitespace-nowrap`}>{RESERVATION_TYPE_LABEL[reservation.type]}</td>}
                  <td className={`${TABLE_CELL} whitespace-nowrap`}>
                    {reservation.roomName}
                    {!isWholeDayType(reservation.type) && <span className="ml-1 text-muted">{formatTimeWIB(reservation.startsAt)}</span>}
                  </td>
                  <td className={TABLE_CELL}>{reservation.purpose}</td>
                  <td className={`${TABLE_CELL} text-center`}>
                    <ReservationStatusBadge status={reservation.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* On narrow screens the table becomes a list, like the borrower's history. */}
          <ul className="flex flex-col sm:hidden">
            {rows.map((reservation) => (
              <li key={reservation.id} className="border-b border-border py-3 first:pt-0 last:border-b-0">
                <div className="mb-1 flex items-start justify-between gap-3">
                  <span className="min-w-0 text-sm font-medium break-words">{reservation.borrowerName}</span>
                  <ReservationStatusBadge status={reservation.status} size="sm" />
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  {withType && (
                    <>
                      <dt className="text-primary">Tipe</dt>
                      <dd>{RESERVATION_TYPE_LABEL[reservation.type]}</dd>
                    </>
                  )}
                  <dt className="text-primary">{unitLabel}</dt>
                  <dd>
                    {reservation.roomName}{" "}
                    {!isWholeDayType(reservation.type) && <span className="text-muted">{formatTimeWIB(reservation.startsAt)} WIB</span>}
                  </dd>
                  <dt className="text-primary">Keperluan</dt>
                  <dd className="break-words">{reservation.purpose}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
