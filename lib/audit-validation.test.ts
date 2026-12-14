import { describe, expect, it } from "vitest";
import { isAuditChatContext } from "./audit-validation";
import type { AuditChatContext } from "./audit-validation";

function validContext(): AuditChatContext {
  return {
    url: "https://example.com",
    overallScore: 72,
    pageSpeedScore: 81,
    checks: [
      {
        id: "titleTag",
        label: "Title Tag",
        status: "pass",
        verdict: "Title tag found: Example Domain",
        details: [],
      },
      {
        id: "metaDescription",
        label: "Meta Description",
        status: "fail",
        verdict: "No meta description found.",
        details: ["Add a 120-160 character description."],
      },
    ],
    psiMetrics: [
      { id: "fcp", label: "First Contentful Paint", value: "1.2s", score: 90 },
      { id: "lcp", label: "Largest Contentful Paint", value: "2.1s", score: 80 },
    ],
    pages: [
      {
        url: "https://example.com",
        status: "success",
        overallScore: 72,
        pageSpeedScore: 81,
        checks: { titleTag: "pass", metaDescription: "fail" },
      },
      {
        url: "https://example.com/about",
        status: "failed",
        overallScore: -1,
        pageSpeedScore: -1,
        checks: {},
        error: "HTTP 403",
      },
    ],
  };
}

describe("isAuditChatContext", () => {
  it("accepts a complete audit payload", () => {
    expect(isAuditChatContext(validContext())).toBe(true);
  });

  it("rejects a check missing status or details", () => {
    const missingStatus = validContext();
    // Simulate a stale or hand-rolled payload that used to crash
    // buildSystemPrompt() on check.status.toUpperCase().
    delete (missingStatus.checks[0] as Partial<AuditChatContext["checks"][0]>).status;
    expect(isAuditChatContext(missingStatus)).toBe(false);

    const missingDetails = validContext();
    delete (missingDetails.checks[0] as Partial<AuditChatContext["checks"][0]>).details;
    expect(isAuditChatContext(missingDetails)).toBe(false);
  });

  it("rejects unknown check statuses and non-string details", () => {
    const badStatus = validContext();
    (badStatus.checks[0] as { status: string }).status = "warning";
    expect(isAuditChatContext(badStatus)).toBe(false);

    const badDetails = validContext();
    (badDetails.checks[0] as { details: unknown[] }).details = [42];
    expect(isAuditChatContext(badDetails)).toBe(false);
  });

  it("rejects malformed speed metrics", () => {
    const missingScore = validContext();
    delete (missingScore.psiMetrics[0] as Partial<AuditChatContext["psiMetrics"][0]>).score;
    expect(isAuditChatContext(missingScore)).toBe(false);

    const badLabel = validContext();
    (badLabel.psiMetrics[0] as { label: unknown }).label = null;
    expect(isAuditChatContext(badLabel)).toBe(false);
  });

  it("rejects malformed per-page data", () => {
    const badPage = validContext();
    (badPage.pages![0] as { status: string }).status = "done";
    expect(isAuditChatContext(badPage)).toBe(false);

    const badChecks = validContext();
    (badChecks.pages![0] as { checks: Record<string, unknown> }).checks = {
      titleTag: 1,
    };
    expect(isAuditChatContext(badChecks)).toBe(false);
  });

  it("accepts an audit without per-page data", () => {
    const context = validContext();
    delete context.pages;
    expect(isAuditChatContext(context)).toBe(true);
  });

  it("rejects non-objects and missing scores", () => {
    expect(isAuditChatContext(null)).toBe(false);
    expect(isAuditChatContext("audit")).toBe(false);

    const noScore = validContext() as unknown as Record<string, unknown>;
    delete noScore.overallScore;
    expect(isAuditChatContext(noScore)).toBe(false);
  });
});
