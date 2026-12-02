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

    const parentLink = within(aside).getByRole("link", { name: "Menu Induk" });
    expect(parentLink.getAttribute("aria-current")).toBeNull();
    expect(parentLink.className).toContain("bg-primary-soft");

    const childLink = within(aside).getByRole("link", { name: "Anak B" });
    expect(childLink.getAttribute("aria-current")).toBe("page");
    expect(childLink.className).toContain("bg-primary");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Anak B");
  });

  it("opens the mobile drawer with grouped navigation and closes it on link click", () => {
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

    fireEvent.click(within(dialog).getByRole("link", { name: "Anak A" }));
    expect(screen.queryByRole("dialog", { name: "Menu navigasi" })).toBeNull();
  });
});
