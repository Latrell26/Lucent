"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CircleAlert,
  Info,
  MessageSquarePlus,
} from "lucide-react";
import type { Recommendation } from "@/lib/audit-types";
import { cn } from "@/lib/utils";

type SeverityFilter = "all" | "high" | "medium";

const SEVERITY_META: Record<
  Recommendation["severity"],
  { label: string; icon: typeof AlertTriangle; text: string }
> = {
  high: {
    label: "High priority",
    icon: CircleAlert,
    text: "text-danger",
  },
  medium: {
    label: "Medium priority",
    icon: AlertTriangle,
    text: "text-warning",
  },
  low: {
    label: "Low priority",
    icon: Info,
    text: "text-muted-foreground",
  },
};

function RecommendationRow({
  recommendation,
  index,
  onAskAi,
}: {
  recommendation: Recommendation;
  index: number;
  onAskAi: (prompt: string) => void;
}) {
  const meta = SEVERITY_META[recommendation.severity];
  const Icon = meta.icon;

  return (
    <article className="py-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">
          {index + 1}. {recommendation.title}
        </h3>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 text-xs font-medium",
            meta.text,
          )}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {meta.label}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        {recommendation.body}
      </p>
      <div className="mt-2.5 flex items-start gap-2">
        <ArrowRight
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        />
        <p className="text-sm font-medium text-foreground">
          {recommendation.action}
        </p>
      </div>
      <div className="mt-2.5">
        <button
          type="button"
          onClick={() =>
            onAskAi(
              `How do I fix "${recommendation.title}" in plain, step-by-step terms?`,
            )
          }
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2 -ml-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <MessageSquarePlus aria-hidden="true" className="size-3.5" />
          Ask AI about this
        </button>
      </div>
    </article>
  );
}

export function RecommendationsSection({
  recommendations,
  onAskAi,
}: {
  recommendations: Recommendation[];
  onAskAi: (prompt: string) => void;
}) {
  const [filter, setFilter] = useState<SeverityFilter>("all");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prefersReducedMotion = useReducedMotion() ?? false;

  const highList = recommendations.filter((r) => r.severity === "high");
  const mediumList = recommendations.filter((r) => r.severity === "medium");

  const tabs: { id: SeverityFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: recommendations.length },
    { id: "high", label: "High", count: highList.length },
    { id: "medium", label: "Medium", count: mediumList.length },
  ];

  const visible =
    filter === "high"
      ? highList
      : filter === "medium"
        ? mediumList
        : recommendations;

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
    <section
      aria-labelledby="fixes-heading"
      className="min-w-0 lg:sticky lg:top-20 lg:col-span-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="fixes-heading"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          What to fix, in order
        </h2>

        {recommendations.length > 0 ? (
          <div
            role="tablist"
            aria-label="Filter fixes by priority"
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
                  id={`rec-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="rec-tabpanel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setFilter(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    "relative inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    selected
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {selected ? (
                    <motion.span
                      layoutId="rec-filter-pill"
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
        ) : null}
      </div>

      {recommendations.length === 0 ? (
        <p className="mt-4 border-y border-border/70 py-4 text-sm text-muted-foreground">
          No recommendations yet — run an audit first, or all checks passed.
        </p>
      ) : (
        <div
          id="rec-tabpanel"
          role="tabpanel"
          aria-labelledby={`rec-tab-${filter}`}
        >
          {visible.length > 0 ? (
            <div className="mt-4 divide-y divide-border/70 border-y border-border/70">
              {visible.map((recommendation, index) => (
                <RecommendationRow
                  key={recommendation.id}
                  recommendation={recommendation}
                  index={index}
                  onAskAi={onAskAi}
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 border-y border-border/70 py-4 text-sm text-muted-foreground">
              No {filter}-priority fixes in this audit.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
