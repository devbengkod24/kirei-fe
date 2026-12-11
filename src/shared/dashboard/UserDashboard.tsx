import type { Announcement } from "@/types/announcement";
import type { ReservationSummary } from "@/types/reservation";
import { StatTile } from "@/shared/admin-dashboard/StatTile";
import { DashboardHero } from "./DashboardHero";
import { LatestAnnouncementsCard } from "./LatestAnnouncementsCard";
import { ReservationLogCalendar } from "./ReservationLogCalendar";
import { TodayReservationCard } from "./TodayReservationCard";

export interface UserDashboardData {
  userName: string;
  /** "YYYY-MM-DD" in WIB */
  todayKey: string;
  totalReservations: number;
  todayReservation: ReservationSummary | null;
  reservationStarts: string[];
  announcements: Announcement[];
  /** Set in the "empty" data mode: the borrower whose requests in this browser fill the figures. */
  liveOwnerId?: string;
}

export interface UserDashboardLinks {
  reservationDetail: string;
  createReservation: string;
  announcements: string;
}

export interface UserDashboardProps {
  data: UserDashboardData;
  links: UserDashboardLinks;
}

/** Dashboard for borrowers (ormawa and dosen share this screen). */
export function UserDashboard({ data, links }: UserDashboardProps) {
  return (
    <div className="flex flex-col gap-4">
      <DashboardHero userName={data.userName} />

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[11fr_10fr_15fr]">
        <ReservationLogCalendar todayKey={data.todayKey} reservationStarts={data.reservationStarts} />

        <div className="flex flex-col gap-4">
          <StatTile label="Total Reservasi" value={data.totalReservations} iconSrc="/icons/stat-reservation.svg" tone="accent" />
          <TodayReservationCard
            reservation={data.todayReservation}
            detailHref={links.reservationDetail}
            createHref={links.createReservation}
            className="flex-1"
          />
        </div>

        <LatestAnnouncementsCard
          announcements={data.announcements}
          allHref={links.announcements}
          className="lg:col-span-2 xl:col-span-1"
        />
      </div>
    </div>
  );
}
