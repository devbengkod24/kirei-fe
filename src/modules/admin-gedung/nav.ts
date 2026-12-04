import type { NavGroupConfig } from "@/shared/layout/RoleShell";
import { ADMIN_GEDUNG_ROUTES } from "./routes";

export const ADMIN_GEDUNG_NAV: NavGroupConfig[] = [
  {
    label: "Ringkasan",
    items: [
      { label: "Dashboard", href: ADMIN_GEDUNG_ROUTES.dashboard, iconSrc: "/icons/nav/dashboard.svg" },
    ],
  },
  {
    label: "Pengelolaan Gedung",
    items: [
      { label: "Kelola Ruangan", href: ADMIN_GEDUNG_ROUTES.rooms, iconSrc: "/icons/nav/manage-rooms.svg" },
      { label: "Kelola Jadwal", href: ADMIN_GEDUNG_ROUTES.lecturerSchedule, iconSrc: "/icons/nav/reservation-history.svg" },
    ],
  },
  {
    label: "Operasional Reservasi",
    items: [
      {
        label: "Reservasi Internal",
        href: ADMIN_GEDUNG_ROUTES.internalReservation,
        iconSrc: "/icons/nav/internal-reservation.svg",
      },
      {
        label: "Kelola Reservasi",
        href: ADMIN_GEDUNG_ROUTES.reservations,
        iconSrc: "/icons/nav/manage-reservations.svg",
        children: [
          { label: "Persetujuan", href: ADMIN_GEDUNG_ROUTES.reservationApprovals },
          { label: "Riwayat Reservasi", href: ADMIN_GEDUNG_ROUTES.reservationHistory },
        ],
      },
    ],
  },
  {
    label: "Layanan & Info",
    items: [
      { label: "Laporan Pengguna", href: ADMIN_GEDUNG_ROUTES.reports, iconSrc: "/icons/nav/user-reports.svg" },
      { label: "Pengumuman", href: ADMIN_GEDUNG_ROUTES.announcements, iconSrc: "/icons/nav/announcements.svg", iconSize: 20 },
    ],
  },
];
