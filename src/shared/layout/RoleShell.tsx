import { AppBrand } from "@/components/brand/AppBrand";
import { Shell, type NavGroup } from "@/components/layout/Shell";
import { MaskIcon } from "@/components/ui/MaskIcon";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { LogoutButton } from "./LogoutButton";

export interface NavSubLinkConfig {
  label: string;
  href: string;
  activePattern?: string;
}

export interface NavLinkConfig {
  label: string;
  href: string;
  /** Single-color SVG in /public, rendered with MaskIcon so it follows the text color. */
  iconSrc: string;
  iconSize?: number;
  activePattern?: string;
  children?: NavSubLinkConfig[];
}

export interface NavGroupConfig {
  label?: string;
  items: NavLinkConfig[];
}

export interface RoleShellProps {
  /** Each group is separated by a divider line and optional domain heading. */
  nav: NavGroupConfig[];
  headerEnd: React.ReactNode;
  children: React.ReactNode;
}

/** Sidebar, header and logout shared by every role; only the menu and header content differ. */
export function RoleShell({ nav, headerEnd, children }: RoleShellProps) {
  const navGroups: NavGroup[] = nav.map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({
      href: item.href,
      label: item.label,
      icon: <MaskIcon src={item.iconSrc} size={item.iconSize} />,
      activePattern: item.activePattern,
      children: item.children,
    })),
  }));

  return (
    <Shell
      brand={<AppBrand />}
      navGroups={navGroups}
      sidebarFooter={<LogoutButton />}
      headerEnd={headerEnd}
      segmentLabels={RESERVATION_TYPE_LABEL}
    >
      {children}
    </Shell>
  );
}
