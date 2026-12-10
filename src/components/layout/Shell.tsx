"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/Breadcrumb";
import { MaskIcon } from "@/components/ui/MaskIcon";

export interface NavSubItem {
  href: string;
  label: string;
  /** RegExp source; when set it replaces prefix matching. */
  activePattern?: string;
}

export interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  /** RegExp source; when set it replaces prefix matching. */
  activePattern?: string;
  children?: NavSubItem[];
}

export interface NavGroup {
  /** Optional heading shown above the group. */
  label?: string;
  items: NavItem[];
}

export interface ShellProps {
  brand: React.ReactNode;
  /** Each group is set apart by spacing and an optional domain heading. */
  navGroups: NavGroup[];
  sidebarFooter?: React.ReactNode;
  headerEnd?: React.ReactNode;
  /** Breadcrumb labels for sub-pages that have no menu entry, keyed by the URL segment after the menu href. */
  segmentLabels?: Record<string, string>;
  children: React.ReactNode;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function matches(pathname: string, item: { href: string; activePattern?: string }) {
  if (item.activePattern) return new RegExp(item.activePattern).test(pathname);
  return isActive(pathname, item.href);
}

/** Header trail: first menu item (home) › menu › sub-menu or sub-page. */
function breadcrumbTrail(items: NavItem[], pathname: string, segmentLabels: Record<string, string>): BreadcrumbItem[] {
  const parent = items.find((item) => item.children?.some((child) => matches(pathname, child)) || matches(pathname, item));
  if (!parent) return [];

  const home = items[0];
  const trail: BreadcrumbItem[] = parent === home ? [] : [{ label: home.label, href: home.href }];
  trail.push({ label: parent.label, href: parent.href });

  const child = parent.children?.find((entry) => matches(pathname, entry));
  const segment = pathname.startsWith(`${parent.href}/`) ? pathname.slice(parent.href.length + 1) : "";
  if (child) trail.push({ label: child.label });
  else if (segmentLabels[segment]) trail.push({ label: segmentLabels[segment] });

  return trail;
}

function NavList({
  groups,
  pathname,
  openOverrides,
  onToggleItem,
  onNavigate,
}: {
  groups: NavGroup[];
  pathname: string;
  openOverrides: Record<string, boolean>;
  onToggleItem: (href: string, currentlyOpen: boolean) => void;
  onNavigate?: () => void;
}) {
  const headingIdPrefix = useId();

  return (
    <>
      {groups.map((group, index) => {
        const headingId = group.label ? `${headingIdPrefix}-group-${index}` : undefined;
        return (
          <div
            key={group.label ?? index}
            className={index > 0 ? "mx-4 mt-6" : "mx-4"}
          >
            {group.label && (
              <p
                id={headingId}
                className="px-4 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase"
              >
                {group.label}
              </p>
            )}
            <ul aria-labelledby={headingId} className="flex flex-col">
              {group.items.map((item, itemIndex) => {
                const hasChildren = Boolean(item.children && item.children.length > 0);
                const childActive = Boolean(item.children?.some((child) => matches(pathname, child)));
                const parentActive = !childActive && matches(pathname, item);
                const isRouteInside = childActive || matches(pathname, item);
                const isOpen = hasChildren ? (openOverrides[item.href] ?? isRouteInside) : false;
                const subMenuId = `${headingIdPrefix}-submenu-${index}-${itemIndex}`;
                const parentClass = parentActive
                  ? "bg-secondary-strong font-semibold text-on-secondary shadow-segment"
                  : childActive
                    ? "font-semibold text-secondary-ink hover:bg-secondary-soft"
                    : "text-muted hover:bg-secondary-soft hover:text-secondary-ink";

                return (
                  <li key={item.href} className="py-0.5">
                    {hasChildren ? (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={subMenuId}
                        onClick={() => onToggleItem(item.href, isOpen)}
                        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-4 text-left text-sm font-medium transition-colors ${parentClass}`}
                      >
                        <span className="flex items-center gap-2">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        <MaskIcon
                          src="/icons/chevron-down-small.svg"
                          size={16}
                          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={parentActive ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors ${parentClass}`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    )}
                    {hasChildren && isOpen && item.children && (
                      <ul id={subMenuId} className="mt-0.5 ml-6 flex flex-col gap-0.5 border-l-2 border-border pl-2">
                        {item.children.map((child) => {
                          const subActive = matches(pathname, child);
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                onClick={onNavigate}
                                aria-current={subActive ? "page" : undefined}
                                className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-medium transition-colors ${
                                  subActive
                                    ? "bg-secondary-strong font-semibold text-on-secondary shadow-segment"
                                    : "text-muted hover:bg-secondary-soft hover:text-secondary-ink"
                                }`}
                              >
                                <span>{child.label}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </>
  );
}

export function Shell({ brand, navGroups, sidebarFooter, headerEnd, segmentLabels = {}, children }: ShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userOverride, setUserOverride] = useState<{ pathname: string; open: Record<string, boolean> }>({
    pathname,
    open: {},
  });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const openOverrides = userOverride.pathname === pathname ? userOverride.open : {};
  const toggleItem = (href: string, currentlyOpen: boolean) => {
    setUserOverride({
      pathname,
      open: { ...openOverrides, [href]: !currentlyOpen },
    });
  };

  const allItems = navGroups.flatMap((group) => group.items);
  const pageTitle =
    allItems.flatMap((item) => item.children ?? []).find((child) => matches(pathname, child))?.label ??
    allItems.find((item) => matches(pathname, item))?.label ??
    "";
  const trail = breadcrumbTrail(allItems, pathname, segmentLabels);

  useEffect(() => {
    if (!drawerOpen) return;

    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";
    const menuButton = menuButtonRef.current;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      menuButton?.focus();
    };
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        aria-label="Navigasi samping"
        className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col justify-between border-r border-border bg-surface pb-8 md:flex"
      >
        <div className="flex flex-col gap-10 overflow-y-auto py-5">
          <div className="py-2 pr-2 pl-6">{brand}</div>
          <nav aria-label="Menu utama">
            <NavList groups={navGroups} pathname={pathname} openOverrides={openOverrides} onToggleItem={toggleItem} />
          </nav>
        </div>
        {sidebarFooter && <div className="px-4">{sidebarFooter}</div>}
      </aside>

      {drawerOpen && (
        <div role="dialog" aria-modal="true" aria-label="Menu navigasi" className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-ink/40" onClick={closeDrawer} aria-hidden="true" />
          <div className="relative flex h-full w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-surface pb-6">
            <div className="flex flex-col gap-6 py-4">
              <div className="flex items-center justify-between pr-2 pl-6">
                {brand}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Tutup menu"
                  className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-page"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <nav aria-label="Menu utama">
                <NavList
                  groups={navGroups}
                  pathname={pathname}
                  openOverrides={openOverrides}
                  onToggleItem={toggleItem}
                  onNavigate={closeDrawer}
                />
              </nav>
            </div>
            {sidebarFooter && <div className="px-4">{sidebarFooter}</div>}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[69px] items-center justify-between gap-3 bg-page/90 px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              aria-expanded={drawerOpen}
              className="flex size-11 items-center justify-center rounded-xl bg-surface text-ink shadow-card hover:bg-primary-soft md:hidden"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="sr-only">{pageTitle}</h1>
            {/* One line only: it scrolls sideways when long, and small screens drop the home crumb. */}
            <div className="min-w-0 overflow-x-auto whitespace-nowrap [&_ol]:flex-nowrap max-sm:[&_li:first-child:nth-last-child(n+3)]:hidden max-sm:[&_li:first-child:nth-last-child(n+3)+li>svg]:hidden">
              {trail.length > 0 && <Breadcrumb items={trail} />}
            </div>
          </div>
          {headerEnd}
        </header>

        <main className="flex flex-1 flex-col px-4 pt-5 pb-6 md:px-6">{children}</main>
      </div>
    </div>
  );
}
