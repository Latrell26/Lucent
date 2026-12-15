import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { vi } from "vitest";

vi.mock("framer-motion", () => {
  const createMotionComponent = (tag: string) => {
    const Component = ({
      children,
      ...props
    }: React.PropsWithChildren<Record<string, unknown>>) => {
      const rest = { ...props };
      delete rest.initial;
      delete rest.animate;
      delete rest.exit;
      delete rest.transition;
      delete rest.layoutId;
      return React.createElement(tag, rest, children);
    };
    Component.displayName = `MockMotion(${tag})`;
    return Component;
  };

  return {
    useReducedMotion: vi.fn(() => false),
    AnimatePresence: ({ children }: React.PropsWithChildren) =>
      React.createElement(React.Fragment, null, children),
    motion: {
      span: createMotionComponent("span"),
      nav: createMotionComponent("nav"),
    },
  };
});

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  afterEach(() => {
    vi.mocked(usePathname).mockReturnValue("/");
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("marks the active top-level route and keeps nested routes active", () => {
    vi.mocked(usePathname).mockReturnValue("/results/ai-summary");
    render(<SiteHeader />);

    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(primary).toBeInTheDocument();
    const home = screen.getByRole("link", { name: "Lucent" });
    expect(home).toHaveAttribute("href", "/");
    const results = screen.getByRole("link", { name: "Results" });
    expect(results).toHaveAttribute("aria-current", "page");
  });

  it("opens and closes the mobile menu with the button, Escape, and outside click", async () => {
    vi.mocked(usePathname).mockReturnValue("/");
    render(<SiteHeader />);

    const toggle = screen.getByRole("button", { name: /Open navigation menu/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Mobile primary" })
    ).not.toBeInTheDocument();

    await userEvent.click(toggle);
    expect(
      screen.getByRole("button", { name: /Close navigation menu/i })
    ).toHaveAttribute("aria-expanded", "true");
    const mobileNav = screen.getByRole("navigation", {
      name: "Mobile primary",
    });
    expect(mobileNav).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(
      screen.queryByRole("navigation", { name: "Mobile primary" })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /Open navigation menu/i })
    );
    await userEvent.click(screen.getByRole("link", { name: "Lucent" }));
    expect(
      screen.queryByRole("navigation", { name: "Mobile primary" })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /Open navigation menu/i })
    );
    await userEvent.click(document.body);
    expect(
      screen.queryByRole("navigation", { name: "Mobile primary" })
    ).not.toBeInTheDocument();
  });
});
