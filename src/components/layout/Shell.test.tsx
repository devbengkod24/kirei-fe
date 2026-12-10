// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Shell, type NavGroup } from "./Shell";

let currentPath = "/item-satu";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
}));

const GROUPS: NavGroup[] = [
  {
    label: "Grup A",
    items: [
      {
        href: "/item-satu",
        label: "Item Satu",
        icon: <span aria-hidden="true" />,
      },
      {
        href: "/induk",
        label: "Menu Induk",
        icon: <span aria-hidden="true" />,
        children: [
          {
            href: "/induk/anak-a",
            label: "Anak A",
            activePattern: "^/induk(/anak-a)?/?$",
          },
          {
            href: "/induk/anak-b",
            label: "Anak B",
            activePattern: "^/induk/anak-b/?$",
          },
        ],
      },
    ],
  },
  {
    label: "Grup B",
    items: [
      {
        href: "/item-dua",
        label: "Item Dua",
        icon: <span aria-hidden="true" />,
      },
    ],
  },
];

afterEach(cleanup);

describe("Shell", () => {
  it("renders labelled nav groups, marks active child link, and sets page title from active child", () => {
    currentPath = "/induk/anak-b";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS}>
        <div>Konten</div>
      </Shell>,
    );

    const aside = screen.getByRole("complementary", { name: "Navigasi samping" });
    expect(within(aside).getByText("Grup A")).toBeTruthy();
    expect(within(aside).getByText("Grup B")).toBeTruthy();
    expect(within(aside).getByRole("list", { name: "Grup A" })).toBeTruthy();
    expect(within(aside).getByRole("list", { name: "Grup B" })).toBeTruthy();

    const parentButton = within(aside).getByRole("button", { name: "Menu Induk" });
    expect(parentButton.getAttribute("aria-expanded")).toBe("true");
    expect(parentButton.className).toContain("text-secondary-ink");

    const childLink = within(aside).getByRole("link", { name: "Anak B" });
    expect(childLink.getAttribute("aria-current")).toBe("page");
    expect(childLink.className).toContain("bg-secondary-strong");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Anak B");
  });

  it("collapses sub-menus by default outside their routes and toggles them on click", () => {
    currentPath = "/item-satu";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS}>
        <div>Konten</div>
      </Shell>,
    );

    const aside = screen.getByRole("complementary", { name: "Navigasi samping" });
    const parentButton = within(aside).getByRole("button", { name: "Menu Induk" });
    expect(parentButton.getAttribute("aria-expanded")).toBe("false");
    expect(within(aside).queryByRole("link", { name: "Anak A" })).toBeNull();
    expect(within(aside).queryByRole("link", { name: "Anak B" })).toBeNull();

    fireEvent.click(parentButton);
    expect(parentButton.getAttribute("aria-expanded")).toBe("true");
    expect(within(aside).getByRole("link", { name: "Anak A" })).toBeTruthy();
    expect(within(aside).getByRole("link", { name: "Anak B" })).toBeTruthy();

    fireEvent.click(parentButton);
    expect(parentButton.getAttribute("aria-expanded")).toBe("false");
    expect(within(aside).queryByRole("link", { name: "Anak A" })).toBeNull();
  });

  it("opens the mobile drawer with grouped navigation, expands sub-menu without closing drawer, and closes on link click", () => {
    currentPath = "/item-satu";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS}>
        <div>Konten</div>
      </Shell>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Buka menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu navigasi" });
    expect(within(dialog).getByText("Grup A")).toBeTruthy();
    expect(within(dialog).getByText("Grup B")).toBeTruthy();
    expect(within(dialog).queryByRole("link", { name: "Anak A" })).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Menu Induk" }));
    expect(screen.getByRole("dialog", { name: "Menu navigasi" })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("link", { name: "Anak A" }));
    expect(screen.queryByRole("dialog", { name: "Menu navigasi" })).toBeNull();
  });

  it("shows the trail from the first menu item through parent and child in the header", () => {
    currentPath = "/induk/anak-b";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS}>
        <div>Konten</div>
      </Shell>,
    );

    const trail = within(screen.getByRole("banner")).getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(trail).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/item-satu", "/induk"]);
    expect(within(trail).getByText("Anak B").getAttribute("aria-current")).toBe("page");
  });

  it("appends the label of a known sub-page segment to the trail", () => {
    currentPath = "/item-dua/gor";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS} segmentLabels={{ gor: "GOR" }}>
        <div>Konten</div>
      </Shell>,
    );

    const trail = within(screen.getByRole("banner")).getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(trail).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/item-satu", "/item-dua"]);
    expect(within(trail).getByText("GOR").getAttribute("aria-current")).toBe("page");
  });

  it("shows only the current page on the first menu item", () => {
    currentPath = "/item-satu";

    render(
      <Shell brand={<span>Brand</span>} navGroups={GROUPS}>
        <div>Konten</div>
      </Shell>,
    );

    const trail = within(screen.getByRole("banner")).getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(trail).queryByRole("link")).toBeNull();
    expect(within(trail).getByText("Item Satu").getAttribute("aria-current")).toBe("page");
  });
});
