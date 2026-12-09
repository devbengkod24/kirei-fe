"use client";

import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { formatDateShortWIB, formatTimeWIB } from "@/lib/date";
import { isWholeDayType } from "@/shared/reservation/reservationTime";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { vehicleText } from "@/shared/reservation/vehicleTrip";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import { rowsOfView, TypeViewSwitch, useTypeView } from "./TypeViewSwitch";

export interface IncomingRequestsCardProps {
  requests: ReservationRequest[];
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

const MAX_ROWS = 4;

/** A vehicle request gets its units on approval, so until then it shows the vehicle type asked for. */
const unitText = (request: ReservationRequest) => request.roomName || vehicleText(request.trip) || "-";

/** Pending reservation requests in scope, highlighting cross-faculty borrowers for owner approval. */
export function IncomingRequestsCard({ requests, allHref, showType = false, types, hrefByType, note, className = "" }: IncomingRequestsCardProps) {
  const { view, setView, switchable } = useTypeView(types);
  const rows = rowsOfView(requests, view).slice(0, MAX_ROWS);
  const withType = switchable ? view === "semua" : showType;
  const unitLabel = view === "ruangan" ? "Ruangan" : withType || switchable ? "Unit" : "Ruangan / Unit";
  const href = (view !== "semua" && hrefByType?.[view]) || allHref;

  return (
    <Card as="section" aria-labelledby="incoming-requests-title" className={`flex flex-col gap-3 p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Image src="/icons/reservation.svg" alt="" width={20} height={20} />
          <h2 id="incoming-requests-title" className="text-base font-semibold sm:text-lg">
            Permohonan Menunggu Persetujuan
          </h2>
        </div>
        <Link
          href={href}
          className="-my-3 inline-flex min-h-11 items-center gap-1.5 text-[11px] text-primary underline-offset-4 hover:underline"
        >
          Tinjau semua
          <Image src="/icons/chevron-right-all.svg" alt="" width={4} height={6} />
        </Link>
      </div>
      {switchable && types && (
        <TypeViewSwitch name="incoming-view" label="Tampilkan permohonan untuk" types={types} value={view} onChange={setView} />
      )}
      {note && view === "semua" && <p className="-mt-1 text-xs text-muted">{note}</p>}

      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">Tidak ada permohonan reservasi yang menunggu persetujuan.</p>
      ) : (
        <>
          {/* The Tipe column makes the table wider than a tablet's card; it scrolls inside the card, not the page. */}
          <div className="hidden overflow-x-auto sm:block">
            <table className={`${TABLE} text-left`}>
              <caption className="sr-only">Daftar permohonan reservasi menunggu persetujuan</caption>
              <thead>
                <tr className={TABLE_ROW}>
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Pemesan</th>
                  {withType && <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Tipe</th>}
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>{unitLabel}</th>
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Jadwal</th>
                  <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Keperluan</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((request) => (
                  <tr key={request.id} className={`${TABLE_ROW} last:border-b-0`}>
                    <td className={TABLE_CELL}>
                      <div className="flex flex-col gap-1">
                        <span className="max-w-[200px] truncate font-medium" title={request.borrowerName}>
                          {request.borrowerName}
                        </span>
                        {request.isCrossFaculty && (
                          <div>
                            <Badge tone="warning" size="sm">
                              {request.borrowerFakultasName ? `Lintas Fakultas (${request.borrowerFakultasName})` : "Lintas Fakultas"}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </td>
                    {withType && <td className={`${TABLE_CELL} whitespace-nowrap`}>{RESERVATION_TYPE_LABEL[request.type]}</td>}
                    <td className={`${TABLE_CELL} whitespace-nowrap`}>{unitText(request)}</td>
                    <td className={`${TABLE_CELL} whitespace-nowrap`}>
                      {formatDateShortWIB(request.startsAt)}
                      {!isWholeDayType(request.type) && (
                        <span className="ml-1 text-muted">{formatTimeWIB(request.startsAt)}</span>
                      )}
                    </td>
                    <td className={TABLE_CELL}>{request.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col sm:hidden">
            {rows.map((request) => (
              <li key={request.id} className="border-b border-border py-3 first:pt-0 last:border-b-0">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium break-words">{request.borrowerName}</span>
                  {request.isCrossFaculty && (
                    <Badge tone="warning" size="sm">
                      Lintas Fakultas
                    </Badge>
                  )}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  {withType && (
                    <>
                      <dt className="text-primary">Tipe</dt>
                      <dd>{RESERVATION_TYPE_LABEL[request.type]}</dd>
                    </>
                  )}
                  <dt className="text-primary">{unitLabel}</dt>
                  <dd>{unitText(request)}</dd>
                  <dt className="text-primary">Jadwal</dt>
                  <dd>
                    {formatDateShortWIB(request.startsAt)}
                    {!isWholeDayType(request.type) && ` ${formatTimeWIB(request.startsAt)} WIB`}
                  </dd>
                  <dt className="text-primary">Keperluan</dt>
                  <dd className="break-words">{request.purpose}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
