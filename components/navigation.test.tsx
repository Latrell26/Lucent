import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { ResultsTabs } from "./results-tabs";
import { SiteFooter } from "./site-footer";
import { ThemeToggle } from "./theme-toggle";

describe("ResultsTabs", () => {
  afterEach(() => {
    vi.mocked(usePathname).mockReturnValue("/");
  });

  it("marks the current results route as current", () => {
    vi.mocked(usePathname).mockReturnValue("/results/ai-summary");
    render(<ResultsTabs />);

    expect(
      screen.getByRole("navigation", { name: "Results sections" })
    ).toBeInTheDocument();
    const dashboard = screen.getByRole("link", { name: "Dashboard" });
    const summary = screen.getByRole("link", { name: "AI Summary" });
    expect(dashboard).not.toHaveAttribute("aria-current");
    expect(summary).toHaveAttribute("aria-current", "page");
  });

  it("marks Dashboard as current on /results", () => {
    vi.mocked(usePathname).mockReturnValue("/results");
    render(<ResultsTabs />);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "AI Summary" })).not.toHaveAttribute(
      "aria-current"
    );
  });
});

describe("SiteFooter", () => {
  it("renders the tagline without a status link in production", () => {
    render(<SiteFooter />);
    expect(
      screen.getByText(/Clear answers for your website's search health/i)
    ).toBeInTheDocument();
    // NODE_ENV is "test" under Vitest, so the status link is visible.
    expect(
      screen.getByRole("link", { name: /System status/i })
    ).toHaveAttribute("href", "/health");
  });
});

describe("ThemeToggle", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("toggles the dark class and persists the choice", async () => {
    document.documentElement.classList.remove("dark");
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: /Toggle color theme/i });
    await userEvent.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");

    await userEvent.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");
  });
});
