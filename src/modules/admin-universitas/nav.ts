import type { NavGroupConfig } from "@/shared/layout/RoleShell";
import { ADMIN_UNIVERSITAS_ROUTES, reservationsRoute } from "./routes";

// Pages with a [tipe] segment pick the type with tabs on the page (TypeTabs), not in the sidebar.
export const ADMIN_UNIVERSITAS_NAV: NavGroupConfig[] = [
  {
    label: "Ringkasan",
    items: [
      { label: "Dashboard", href: ADMIN_UNIVERSITAS_ROUTES.dashboard, iconSrc: "/icons/nav/dashboard.svg" },
    ],
  },
  {
    label: "Operasional Reservasi",
    items: [
      {
        label: "Reservasi Internal",
        href: ADMIN_UNIVERSITAS_ROUTES.internalReservation,
        iconSrc: "/icons/nav/internal-reservation.svg",
      },
      {
        label: "Kelola Reservasi",
        href: ADMIN_UNIVERSITAS_ROUTES.reservations,
        iconSrc: "/icons/nav/manage-reservations.svg",
        children: [
          {
            label: "Persetujuan",
            href: reservationsRoute("ruangan", "persetujuan"),
            activePattern: "^/admin/reservasi(/[^/]+(/persetujuan)?)?/?$",
          },
          {
            label: "Riwayat Reservasi",
            href: reservationsRoute("ruangan", "riwayat"),
            activePattern: "^/admin/reservasi/[^/]+/riwayat/?$",
          },
        ],
      },
    ],
  },
  {
    label: "Master Data & Aset",
    items: [
      { label: "Kelola Gedung", href: ADMIN_UNIVERSITAS_ROUTES.buildings, iconSrc: "/icons/nav/manage-buildings.svg" },
      { label: "Kelola Ruangan", href: ADMIN_UNIVERSITAS_ROUTES.rooms, iconSrc: "/icons/nav/manage-rooms.svg" },
      { label: "Kelola Kendaraan", href: ADMIN_UNIVERSITAS_ROUTES.vehicles, iconSrc: "/icons/nav/manage-vehicles.svg" },
    ],
  },
  {
    label: "Administrasi & Info",
    items: [
      { label: "Kelola Pengguna", href: ADMIN_UNIVERSITAS_ROUTES.users, iconSrc: "/icons/nav/manage-users.svg" },
      { label: "Pengumuman", href: ADMIN_UNIVERSITAS_ROUTES.announcements, iconSrc: "/icons/nav/announcements.svg", iconSize: 20 },
    ],
  },
];
