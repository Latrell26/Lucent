# Design System — Lucent (SEO Audit Dashboard)

This document records the established visual system, layout grammar, motion rules, and accessibility floor for `Lucent`.

## 1. Visual World & Color Tokens

**Tone:** Calm, editorial **warm paper, ink & terracotta** (`Operate` mode with a focused `Persuade` entry hero on `/`). Color encodes primary action, selection, and diagnostic status rather than decoration—avoiding generic SaaS blue/purple/emerald defaults.

Defined in `app/globals.css` (`@theme`, `:root`, `.dark`):

| Role | Light (`:root`) | Dark (`.dark`) | Notes |
|---|---|---|---|
| Canvas (`--background`) | `#faf8f5` | `#121110` | Warm editorial paper / warm charcoal |
| Elevated surface (`--card` / `--popover`) | `#ffffff` | `#1b1917` | Used for interactive panels (`AuditPreview`, `Chat`, tooltips) |
| Muted surface (`--muted`) | `#f1ede6` | `#262320` | Segmented tab tracks, skeleton placeholders |
| Primary text (`--foreground`) | `#181614` | `#f5f2ed` | Warm ink |
| Secondary text (`--muted-foreground`) | `#5c5750` | `#a8a299` | WCAG AA ≥4.5:1 on canvas & muted |
| Brand primary (`--primary`) | `#b83b1d` | `#ea7052` | Terracotta (`5.4:1` with `#ffffff` light; `#1a0d08` dark) |
| Focus ring (`--ring`) | `#b83b1d` | `#ea7052` | `focus-visible:ring-3 focus-visible:ring-primary/30` |
| Hairline border (`--border`) | `#e4dfd6` | `rgb(231 224 214 / 0.14)` | Often softened to `border-border/70` |
| Status (`success` / `warning` / `danger`) | `#166534` / `#a16207` / `#b91c1c` | `#4ade80` / `#fbbf24` / `#f87171` | Paired with icon + text (never color alone) |

**Chart rule:** Recharts components (`SpeedChart`, `PageComparisonChart`) must use CSS custom properties synced in both `:root` and `.dark` (`--muted-foreground`, `--foreground`, `--popover`, `--popover-foreground`) and set `itemStyle` on `<Tooltip>` so dark-mode text never falls back to black.

## 2. Typography

- **Font family:** `Geist` (`next/font/google` with `--font-geist-sans`) mapped cleanly in `@theme inline` (`--font-sans`, `--font-heading`).
- **Hierarchy:**
  - Hero `<h1>` (`/`): `text-4xl sm:text-5xl font-semibold tracking-tight text-balance`
  - Page `<h1>` (`/results`, `/results/ai-summary`, `/audit/loading`, `/health`): `text-2xl sm:text-3xl font-semibold tracking-tight`
  - Section `<h2>`: `text-lg font-semibold tracking-tight` or `text-xs font-semibold tracking-wider text-muted-foreground uppercase`
  - **Numeric alignment:** Always use `tabular-nums` on scores, counts, timers, and table numbers.
  - **No eyebrow pills above `<h1>`:** Let the heading speak directly without decorative category pills above it.

## 3. Layout & Anti-Slop Rules

- **Shell:** Sticky `SiteHeader` (`max-w-6xl`, responsive mobile burger menu with `Escape` close) → `<main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">` → `SiteFooter` (`System status` link gated to `process.env.NODE_ENV !== "production"`).
- **Hairline-divided lists over card-soup:** Prefer `divide-y divide-border/70 border-y border-border/70` for technical checks, recommendations, audit stages, and health metrics instead of wrapping every item in individual bordered/shadowed cards.
- **Bounded interactive panels:** Reserve elevated card containers (`rounded-2xl` / `rounded-xl border`) for genuinely interactive or scrollable workspaces (`AuditPreview`, `Chat`). Never nest cards inside cards.
- **Quiet status indicators:** Use inline icon + label (`text-success`, `text-warning`, `text-danger`) for list rows instead of heavy filled pill badges.

## 4. Motion & Interaction

- **Restrained functional motion (`framer-motion`):**
  - Segmented `tablist` indicators (`AuditPreview`, `TechnicalChecksSection`, `RecommendationsSection`) use `layoutId` spring (`stiffness: 420, damping: 34`) with `ArrowLeft`/`ArrowRight` keyboard navigation.
  - Progress bars use compositor-only `transform: scaleX(...)` (`origin-left`, `cubic-bezier(0.16, 1, 0.3, 1)`), never layout-driving `width`.
  - **Reduced motion:** Every `framer-motion` transition and Tailwind animation checks `useReducedMotion()` or `motion-safe:` / `motion-reduce:`.
- **Control ergonomics:** Primary buttons and nav links maintain `min-h-[44px]` (`min-h-[36px]` for compact chips/tabs), `type="url"` + `inputMode="url"` on URL inputs, and clear `focus-visible` terracotta rings.

## 5. Accessibility Floor (WCAG 2.2 AA)

- Skip link (`Skip to main content` → `#main`) and semantic landmarks (`<header>`, `<main>`, `<footer>`, `<nav>`).
- Streaming chat uses `aria-live="off"` on `role="log"` with a dedicated `sr-only` `aria-live="polite"` status announcer (`components/chat.tsx`).
- All charts (`ScoreGauge`, `SpeedChart`, `PageComparisonChart`) provide `role="img"` + `aria-label` summaries and screen-reader-only lists where appropriate.
