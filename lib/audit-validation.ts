import type {
  AuditCheck,
  AuditPageSummary,
  CheckId,
  PsiMetric,
} from "@/lib/audit-types";
import type { AuditResult } from "@/lib/audit-types";

/**
 * The subset of an audit the chat route actually consumes. Narrower than
 * `AuditResult` on purpose: the browser can send a stale or hand-edited
 * payload, and validating only the fields the prompt and `comparePages`
 * touch keeps the check honest (no `aiSummary`/`recommendations` claim).
 */
export type AuditChatContext = Pick<
  AuditResult,
  "url" | "overallScore" | "pageSpeedScore" | "checks" | "psiMetrics"
> & {
  pages?: AuditPageSummary[];
};

const CHECK_STATUSES: ReadonlySet<string> = new Set([
  "pass",
  "partial",
  "fail",
]);

const CHECK_IDS: ReadonlySet<string> = new Set<CheckId>([
  "titleTag",
  "metaDescription",
  "headingStructure",
  "altText",
  "canonicalTag",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isAuditCheck(value: unknown): value is AuditCheck {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.status === "string" &&
    CHECK_STATUSES.has(value.status) &&
    typeof value.verdict === "string" &&
    Array.isArray(value.details) &&
    value.details.every((detail) => typeof detail === "string")
  );
}

function isPsiMetric(value: unknown): value is PsiMetric {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    (typeof value.value === "string" || isFiniteNumber(value.value)) &&
    isFiniteNumber(value.score)
  );
}

function isAuditPageSummary(value: unknown): value is AuditPageSummary {
  if (!isRecord(value)) return false;
  if (typeof value.url !== "string") return false;
  if (value.status !== "success" && value.status !== "failed") return false;
  if (!isFiniteNumber(value.overallScore)) return false;
  if (!isFiniteNumber(value.pageSpeedScore)) return false;
  if (!isRecord(value.checks)) return false;

  for (const [id, status] of Object.entries(value.checks)) {
    if (!CHECK_IDS.has(id as CheckId)) return false;
    if (typeof status !== "string" || !CHECK_STATUSES.has(status)) return false;
  }

  if (value.error !== undefined && typeof value.error !== "string") return false;
  if (value.psiError !== undefined && typeof value.psiError !== "string") {
    return false;
  }

  return true;
}

/**
 * Structural guard for `POST /api/chat` bodies.
 *
 * The previous guard only checked that `checks` was an array, so a payload
 * with a check entry missing `status` crashed `buildSystemPrompt()` on
 * `status.toUpperCase()` and returned a 500. Every field read by the
 * prompt or the `comparePages` tool is validated here instead.
 */
export function isAuditChatContext(value: unknown): value is AuditChatContext {
  if (!isRecord(value)) return false;
  if (typeof value.url !== "string") return false;
  if (!isFiniteNumber(value.overallScore)) return false;
  if (!isFiniteNumber(value.pageSpeedScore)) return false;
  if (!Array.isArray(value.checks) || !value.checks.every(isAuditCheck)) {
    return false;
  }
  if (!Array.isArray(value.psiMetrics) || !value.psiMetrics.every(isPsiMetric)) {
    return false;
  }
  if (value.pages !== undefined) {
    if (!Array.isArray(value.pages)) return false;
    if (!value.pages.every(isAuditPageSummary)) return false;
  }
  return true;
}
