import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { RouteErrorView } from "./route-error-view";

describe("RouteErrorView", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the alert content, logs the error, and wires the retry button", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRetry = vi.fn();
    const error = new Error("boom");

    render(
      <RouteErrorView
        error={error}
        logLabel="[results] render failed"
        title="Something went wrong"
        description="We could not read your audit result."
        retryLabel="Try again"
        onRetry={onRetry}
        secondaryHref="/"
        secondaryLabel="Run a new audit"
        secondaryIcon={<span data-testid="secondary-icon" />}
      />
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Something went wrong" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("We could not read your audit result.")
    ).toBeInTheDocument();
    expect(screen.getByTestId("secondary-icon")).toBeInTheDocument();

    const secondary = screen.getByRole("link", { name: /Run a new audit/i });
    expect(secondary).toHaveAttribute("href", "/");

    expect(consoleSpy).toHaveBeenCalledWith("[results] render failed", error);

    await userEvent.click(screen.getByRole("button", { name: /Try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("supports the start-aligned variant", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <RouteErrorView
        error={new Error("boom")}
        logLabel="[results] render failed"
        title="Something went wrong"
        description="We could not read your audit result."
        retryLabel="Try again"
        onRetry={vi.fn()}
        secondaryHref="/"
        secondaryLabel="Run a new audit"
        secondaryIcon={<span />}
        align="start"
      />
    );
    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("items-start");
    expect(alert.className).not.toContain("text-center");
  });
});
