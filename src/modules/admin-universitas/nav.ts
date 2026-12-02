import type { NavLinkConfig } from "@/shared/layout/RoleShell";
import { ADMIN_UNIVERSITAS_ROUTES } from "./routes";

// Pages with a [tipe] segment pick the type with tabs on the page (TypeTabs), not in the sidebar.
export const ADMIN_UNIVERSITAS_NAV: NavLinkConfig[][] = [
  [
    { label: "Dashboard", href: ADMIN_UNIVERSITAS_ROUTES.dashboard, iconSrc: "/icons/nav/dashboard.svg" },
    {
      label: "Reservasi Internal",
      href: ADMIN_UNIVERSITAS_ROUTES.internalReservation,
      iconSrc: "/icons/nav/internal-reservation.svg",
    },
    { label: "Kelola Reservasi", href: ADMIN_UNIVERSITAS_ROUTES.reservations, iconSrc: "/icons/nav/manage-reservations.svg" },
    { label: "Kelola Gedung", href: ADMIN_UNIVERSITAS_ROUTES.buildings, iconSrc: "/icons/nav/manage-buildings.svg" },
    { label: "Kelola Ruangan", href: ADMIN_UNIVERSITAS_ROUTES.rooms, iconSrc: "/icons/nav/manage-rooms.svg" },
    { label: "Kelola Kendaraan", href: ADMIN_UNIVERSITAS_ROUTES.vehicles, iconSrc: "/icons/nav/manage-vehicles.svg" },
    { label: "Kelola Pengguna", href: ADMIN_UNIVERSITAS_ROUTES.users, iconSrc: "/icons/nav/manage-users.svg" },
    { label: "Pengumuman", href: ADMIN_UNIVERSITAS_ROUTES.announcements, iconSrc: "/icons/nav/announcements.svg", iconSize: 20 },
  ],
];
