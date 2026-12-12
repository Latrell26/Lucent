"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  XCircle,
} from "lucide-react";
import type { AuditCheck, CheckStatus } from "@/lib/audit-types";
import { cn } from "@/lib/utils";

type CheckFilter = "all" | "attention" | "passed";

const STATUS_META: Record<
  CheckStatus,
  { label: string; icon: typeof CheckCircle2; text: string }
> = {
  pass: {
    label: "Pass",
    icon: CheckCircle2,
    text: "text-success",
  },
  partial: {
    label: "Partial",
    icon: AlertTriangle,
    text: "text-warning",
  },
  fail: {
    label: "Fail",
    icon: XCircle,
    text: "text-danger",
  },
};

function StatusIndicator({ status }: { status: CheckStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-xs font-medium",
        meta.text,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {meta.label}
    </span>
  );
}

function CheckRow({
  check,
  prefersReducedMotion,
}: {
  check: AuditCheck;
  prefersReducedMotion: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `check-details-${check.id}`;

  return (
    <div className="py-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{check.label}</h3>
        <StatusIndicator status={check.status} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{check.verdict}</p>
      {check.details.length > 0 ? (
        <div className="mt-2">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded px-1 -ml-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-3.5 transition-transform duration-150",
                expanded && "rotate-90",
              )}
            />
            {expanded ? "Hide details" : "Show details"}
          </button>

          <AnimatePresence initial={false}>
            {expanded ? (
              <motion.ul
                id={detailsId}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={
                  prefersReducedMotion ? undefined : { opacity: 0, height: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.18,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="overflow-hidden border-l-2 border-border/70 pl-3 mt-1.5 space-y-1.5"
              >
                {check.details.map((detail) => (
                  <li key={detail} className="text-sm text-muted-foreground">
                    {detail}
                  </li>
                ))}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}

export function TechnicalChecksSection({ checks }: { checks: AuditCheck[] }) {
  const [filter, setFilter] = useState<CheckFilter>("all");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prefersReducedMotion = useReducedMotion() ?? false;

  const attentionChecks = checks.filter((c) => c.status !== "pass");
  const passedChecks = checks.filter((c) => c.status === "pass");

  const tabs: { id: CheckFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: checks.length },
    { id: "attention", label: "Needs attention", count: attentionChecks.length },
    { id: "passed", label: "Passed", count: passedChecks.length },
  ];

  const visibleChecks =
    filter === "attention"
      ? attentionChecks
      : filter === "passed"
        ? passedChecks
        : checks;

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setFilter(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section aria-labelledby="checks-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="checks-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Technical checks
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Expand any check to see what we found
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter technical checks"
          className="inline-flex rounded-lg bg-muted/80 p-1"
        >
          {tabs.map((tab, index) => {
            const selected = filter === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`checks-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="checks-tabpanel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setFilter(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  "relative inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  selected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="checks-filter-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-md bg-background shadow-xs"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 tabular-nums text-muted-foreground">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="checks-tabpanel"
        role="tabpanel"
        aria-labelledby={`checks-tab-${filter}`}
      >
        {visibleChecks.length > 0 ? (
          <div className="mt-4 grid w-full gap-x-10 divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2">
            {visibleChecks.map((check) => (
              <CheckRow
                key={check.id}
                check={check}
                prefersReducedMotion={prefersReducedMotion}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 border-y border-border/70 py-6 text-sm text-muted-foreground">
            {filter === "attention"
              ? "All technical checks passed — nothing needs attention here."
              : "No checks passed in this audit."}
          </p>
        )}
      </div>
    </section>
  );
}
