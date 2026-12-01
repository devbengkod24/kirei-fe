"use client";

import { usePathname } from "next/navigation";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/Breadcrumb";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { RESERVATION_TYPES } from "@/types/reservation";

export interface ReservationTypeBreadcrumbProps {
  rootHref: string;
  rootLabel?: string;
  parentHref: string;
  parentLabel: string;
}

/** Breadcrumb for reservation creation flows: Dashboard › Parent › optional facility type. */
export function ReservationTypeBreadcrumb({
  rootHref,
  rootLabel = "Dashboard",
  parentHref,
  parentLabel,
}: ReservationTypeBreadcrumbProps) {
  const pathname = usePathname();
  const tipe = RESERVATION_TYPES.find((type) => pathname === `${parentHref}/${type}`);

  const items: BreadcrumbItem[] = [
    { label: rootLabel, href: rootHref },
    { label: parentLabel, href: tipe ? parentHref : undefined },
  ];
  if (tipe) {
    items.push({ label: RESERVATION_TYPE_LABEL[tipe] });
  }

  return <Breadcrumb items={items} />;
}
