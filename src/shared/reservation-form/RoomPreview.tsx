import type { FloorPlanRoom } from "@/types/facility";
import { ROOM_CATEGORY_LABEL } from "./labels";

export interface RoomPreviewProps {
  room: FloorPlanRoom | null;
  /** Faculty whose admin approves, when it is not the borrower's own. */
  approver: string | null;
}

export function RoomPreview({ room, approver }: RoomPreviewProps) {
  return (
    <div aria-live="polite" className="flex flex-col gap-1 rounded-lg bg-primary-soft px-3 py-3">
      <p className="text-[13px] font-semibold tracking-wide">Ruang: {room ? room.code : "belum dipilih"}</p>
      {room ? (
        <p className="text-[11px] text-muted">
          {ROOM_CATEGORY_LABEL[room.category]} · {room.capacity ? `Kapasitas ${room.capacity} orang` : "Kapasitas belum diisi"}
        </p>
      ) : (
        <p className="text-[11px] text-muted">Pilih ruangan pada kalender untuk melihat detailnya.</p>
      )}
      {room && approver && (
        <p className="text-[11px] text-primary">
          Ruangan ini milik {approver}. Reservasi akan disetujui admin {approver}.
        </p>
      )}
    </div>
  );
}
