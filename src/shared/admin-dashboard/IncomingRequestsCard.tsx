import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { formatDateShortWIB, formatTimeWIB } from "@/lib/date";
import { isWholeDayType } from "@/shared/reservation/reservationTime";
import type { ReservationRequest } from "@/types/reservation";

export interface IncomingRequestsCardProps {
  requests: ReservationRequest[];
  allHref: string;
  showType?: boolean;
  className?: string;
}

const MAX_ROWS = 4;

/** Pending reservation requests in scope, highlighting cross-faculty borrowers for owner approval. */
export function IncomingRequestsCard({ requests, allHref, showType = false, className = "" }: IncomingRequestsCardProps) {
  const shown = requests.slice(0, MAX_ROWS);
  const unitLabel = showType ? "Unit" : "Ruangan / Unit";

  return (
    <Card as="section" aria-labelledby="incoming-requests-title" className={`flex flex-col gap-3 p-3 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Image src="/icons/reservation.svg" alt="" width={20} height={20} />
          <h2 id="incoming-requests-title" className="text-sm font-medium">
            Permohonan Menunggu Persetujuan
          </h2>
        </div>
        <Link
          href={allHref}
          className="-my-3 inline-flex min-h-11 items-center gap-1.5 text-[11px] text-primary underline-offset-4 hover:underline"
        >
          Tinjau semua
          <Image src="/icons/chevron-right-all.svg" alt="" width={4} height={6} />
        </Link>
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">Tidak ada permohonan reservasi yang menunggu persetujuan.</p>
      ) : (
        <>
          <table className={`hidden ${TABLE} text-left sm:table`}>
            <caption className="sr-only">Daftar permohonan reservasi menunggu persetujuan</caption>
            <thead>
              <tr className={TABLE_ROW}>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Pemesan</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>{unitLabel}</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Jadwal</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-left`}>Keperluan</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((request) => (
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
                  <td className={`${TABLE_CELL} whitespace-nowrap`}>{request.roomName}</td>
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

          <ul className="flex flex-col sm:hidden">
            {shown.map((request) => (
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
                  <dt className="text-primary">{unitLabel}</dt>
                  <dd>{request.roomName}</dd>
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
