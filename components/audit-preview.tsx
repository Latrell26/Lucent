"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTab = "score" | "checks" | "fix";

const TABS: { id: PreviewTab; label: string }[] = [
  { id: "score", label: "Score" },
  { id: "checks", label: "Checks" },
  { id: "fix", label: "Fix" },
];

const PREVIEW_CHECKS = [
  { label: "Page titles & descriptions", status: "pass" as const },
  { label: "Heading structure", status: "warn" as const },
  { label: "Image alt text", status: "pass" as const },
  { label: "Mobile speed (LCP)", status: "warn" as const },
];

export function AuditPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("score");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prefersReducedMotion = useReducedMotion() ?? false;

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <aside
      aria-label="Illustrative sample audit output"
      className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-[0_14px_34px_-16px_rgb(15_23_42/0.12)] backdrop-blur-sm dark:shadow-[0_14px_34px_-16px_rgb(0_0_0/0.45)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            example-bakery.com
          </p>
          <p className="text-xs text-muted-foreground">
            6 pages audited · Desktop &amp; Mobile
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
          Illustrative preview
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Preview sections"
        className="mt-3.5 inline-flex w-full rounded-lg bg-muted/80 p-1"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`preview-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`preview-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                selected
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {selected ? (
                <motion.span
                  layoutId="audit-preview-pill"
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
            </button>
          );
        })}
      </div>

      <div className="mt-4 min-h-[12.5rem]">
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === "score" ? (
            <motion.div
              key="score"
              id="preview-panel-score"
              role="tabpanel"
              aria-labelledby="preview-tab-score"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Overall SEO score
                  </p>
                  <p className="mt-0.5 text-3xl font-semibold tabular-nums text-foreground">
                    78{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      / 100
                    </span>
                  </p>
                </div>
                <p className="text-right text-xs text-muted-foreground">
                  4 checks passed
                  <br />2 need attention
                </p>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 0.78 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.55,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full w-full origin-left rounded-full bg-primary"
                />
              </div>

              <dl className="grid grid-cols-3 gap-3 border-t border-border/70 pt-3.5 text-xs">
                <div>
                  <dt className="text-muted-foreground">Pages</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
                    6 / 10
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Speed</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
                    74 / 100
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Priority</dt>
                  <dd className="mt-0.5 font-semibold text-warning">2 fixes</dd>
                </div>
              </dl>
            </motion.div>
          ) : null}

          {activeTab === "checks" ? (
            <motion.div
              key="checks"
              id="preview-panel-checks"
              role="tabpanel"
              aria-labelledby="preview-tab-checks"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <ul className="divide-y divide-border/70 text-xs">
                {PREVIEW_CHECKS.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                    {item.status === "pass" ? (
                      <span className="inline-flex items-center gap-1 font-medium text-success">
                        <CheckCircle2 aria-hidden="true" className="size-3.5" />
                        Pass
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-warning">
                        <AlertTriangle aria-hidden="true" className="size-3.5" />
                        Needs work
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          ) : null}

          {activeTab === "fix" ? (
            <motion.div
              key="fix"
              id="preview-panel-fix"
              role="tabpanel"
              aria-labelledby="preview-tab-fix"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-3 text-xs"
            >
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
                Top plain-language fix
              </div>
              <p className="leading-relaxed text-muted-foreground">
                Your <span className="font-medium text-foreground">/menu</span>{" "}
                page has two H1 headings. Keep one main H1 at the top so
                Google knows what the page is about.
              </p>
              <div className="border-t border-border/70 pt-3">
                <p className="font-medium text-foreground">Recommended action</p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  Change the secondary “Seasonal Specials” heading from{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                    &lt;h1&gt;
                  </code>{" "}
                  to{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                    &lt;h2&gt;
                  </code>
                  .
                </p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </aside>
  );
}
