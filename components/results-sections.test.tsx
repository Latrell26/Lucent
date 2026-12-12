import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
      div: createMotionComponent("div"),
      span: createMotionComponent("span"),
      ul: createMotionComponent("ul"),
      nav: createMotionComponent("nav"),
    },
  };
});

import { AuditPreview } from "./audit-preview";
import { RecommendationsSection } from "./recommendations-section";
import { ScoreGauge } from "./score-gauge";
import { TechnicalChecksSection } from "./technical-checks-section";
import type { AuditCheck, Recommendation } from "@/lib/audit-types";

describe("ScoreGauge", () => {
  it("renders N/A when value is negative", () => {
    render(<ScoreGauge value={-1} label="Performance" />);
    expect(
      screen.getByRole("img", { name: /Performance: N\/A \(not measured\)/i })
    ).toBeInTheDocument();
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });

  it("renders clamped score and status label for valid score", () => {
    render(<ScoreGauge value={92} label="Overall SEO" />);
    expect(
      screen.getByRole("img", { name: /Overall SEO: 92 out of 100, Good/i })
    ).toBeInTheDocument();
    expect(screen.getByText("92")).toBeInTheDocument();
  });
});

describe("TechnicalChecksSection", () => {
  const checks: AuditCheck[] = [
    {
      id: "title",
      label: "Title tag",
      status: "pass",
      verdict: "Title tag found.",
      details: ["Example title"],
    },
    {
      id: "meta",
      label: "Meta description",
      status: "fail",
      verdict: "No meta description found.",
      details: ["Add a meta description."],
    },
  ];

  it("filters checks by status and toggles details", async () => {
    render(<TechnicalChecksSection checks={checks} />);

    expect(screen.getByText("Title tag")).toBeInTheDocument();
    expect(screen.getByText("Meta description")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /Needs attention/i }));
    expect(screen.queryByText("Title tag")).not.toBeInTheDocument();
    expect(screen.getByText("Meta description")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Show details/i }));
    expect(screen.getByText("Add a meta description.")).toBeInTheDocument();
  });
});

describe("RecommendationsSection", () => {
  const recs: Recommendation[] = [
    {
      id: "r1",
      title: "Add meta description",
      severity: "high",
      body: "Search snippets are missing a summary.",
      action: "Write a 140-character summary.",
    },
    {
      id: "r2",
      title: "Compress hero image",
      severity: "medium",
      body: "Large image slows mobile load.",
      action: "Convert to WebP.",
    },
  ];

  it("filters by severity and calls onAskAi with a plain-language prompt", async () => {
    const onAskAi = vi.fn();
    render(
      <RecommendationsSection recommendations={recs} onAskAi={onAskAi} />
    );

    await userEvent.click(screen.getByRole("tab", { name: /^High/i }));
    expect(screen.getByText(/Add meta description/i)).toBeInTheDocument();
    expect(screen.queryByText(/Compress hero image/i)).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /Ask AI about this/i })
    );
    expect(onAskAi).toHaveBeenCalledWith(
      expect.stringContaining("Add meta description")
    );
  });
});

describe("AuditPreview", () => {
  it("switches between Score, Checks, and Fix tabs", async () => {
    render(<AuditPreview />);
    expect(screen.getByText("Overall SEO score")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Checks" }));
    expect(screen.getByText("Page titles & descriptions")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Fix" }));
    expect(screen.getByText("Top plain-language fix")).toBeInTheDocument();
  });
});
