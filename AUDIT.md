# Accessibility & Performance Audit (`AUDIT.md`)

**Live URL audited:** `https://lucent-audit.vercel.app`  
**Audit scope:** Mobile preset (Lighthouse + Playwright 390×844 viewport), keyboard-only navigation pass, AI chat accessibility verification, a cross-browser smoke pass (Chromium, Firefox, WebKit desktop, iPhone 15 WebKit), clean production mobile Lighthouse runs on all three routes, and WAVE scans across the five user-facing screens (see §7).

---

## 1. Lighthouse Mobile Scores (Pre-Release Before vs. After — Historical)

> These are pre-release runs, kept as the before/after record for the fixes in
> §2. **For current production scores on all three routes, see §7.**

### Summary Table

| Route | Metric | Before | After | Delta |
|---|---|---:|---:|---:|
| `/` (Home) | **Performance** | 95 | **98** | **+3** |
| `/` (Home) | **Accessibility** | 100 | **100** | 0 |
| `/` (Home) | **Best Practices** | 96 | **100** | **+4** |
| `/` (Home) | **SEO** | 60* | 60* | 0 |
| `/results` (Dashboard) | **Performance** | 92 | **90** | -2 (run variance) |
| `/results` (Dashboard) | **Accessibility** | 100 | **100** | 0 |
| `/results` (Dashboard) | **Best Practices** | 96 | **100** | **+4** |
| `/results/ai-summary` (AI Chat) | **Performance** | 88 | **83** | -5 (run variance) |
| `/results/ai-summary` (AI Chat) | **Accessibility** | 100 | **100** | 0 |
| `/results/ai-summary` (AI Chat) | **Best Practices** | 96 | **100** | **+4** |

> \* **Note on SEO = 60:** Vercel's `.vercel.app` preview/alias deployment serves `x-robots-tag: noindex` (`is-crawlable`), which accounts for the 40-point deduction on preview URLs.

### Core Web Vitals (Mobile)

| Route | FCP (Before → After) | LCP (Before → After) | TBT (Before → After) | CLS (Before → After) |
|---|---|---|---|---|
| `/` | 1.0s → **0.9s** | 1.0s → **0.9s** | 270ms → **160ms** | 0 → **0** |
| `/results` | 1.0s → **1.0s** | 2.5s → **2.5s** | 260ms → **320ms** | 0 → **0** |
| `/results/ai-summary` | 0.9s → **1.0s** | 3.3s → **3.5s** | 240ms → **350ms** | 0 → **0** |

---

## 2. Issues Found & Fixes Applied

### A. Color Contrast (WCAG AA)
- **Finding:** Light-mode `--color-primary` was `#059669` with `#ffffff` foreground text (`3.77:1` contrast ratio — below the `4.5:1` WCAG AA threshold for normal text on buttons like `Run audit`, `Send message`, and primary badges).
- **Fix:** Updated `--color-primary` to `#047857` (`5.48:1` contrast with `#ffffff`) and `--color-primary-hover` to `#065f46` (`7.68:1`) in [app/globals.css](app/globals.css). The palette was later replaced by the Lucent terracotta identity (`#b83b1d`, which also clears AA against white — see [DESIGN.md](DESIGN.md)); this entry is kept as the record of the fix.

### B. Console Error / Missing App Icon
- **Finding:** Lighthouse Best Practices flagged `errors-in-console` (`96/100`) due to a `404` request for `/favicon.ico`.
- **Fix:** Added [app/icon.svg](app/icon.svg) matching the emerald `"A"` brand mark. Best Practices improved from **96 → 100** across all audited routes.

### C. AI-Specific Accessibility (`aria-live` & Stop Button)
- **Finding:**
  1. In [components/chat.tsx](components/chat.tsx), `aria-live="polite"` was set on **both** the `role="log"` message container and the `sr-only` status `<span>`, risking noisy token-by-token re-announcements during streaming.
  2. In [components/ui/ChatActionButton.tsx](components/ui/ChatActionButton.tsx), `guardRef.current` incremented on click and never reset, and `state` never returned to `"idle"` after `"success"` / `"error"`, leaving the button disabled after a single action.
- **Fix:**
  1. Set `aria-live="off"` on the streaming `role="log"` container in [components/chat.tsx](components/chat.tsx) so the dedicated `sr-only` `aria-live="polite"` status region politely announces `"The assistant is writing."` and `"The assistant has finished replying."`.
  2. Fixed `guardRef` reset, added automatic reset back to `"idle"` (`800ms`, or `400ms` when `prefers-reduced-motion` is enabled), and added a `focus-visible` ring offset in [components/ui/ChatActionButton.tsx](components/ui/ChatActionButton.tsx).

### D. Form Error Semantics
- **Finding:** In [components/audit-form.tsx](components/audit-form.tsx), `aria-invalid` and `<form aria-describedby>` only checked `error` and omitted `domainError`.
- **Fix:** Updated both attributes to include `domainError` (`aria-invalid={error || domainError ? true : undefined}`).

---

## 3. Keyboard-Only Walkthrough Results

Tested on mobile viewport (`390×844`) via Playwright keyboard navigation (`Tab`, `Enter`, `Space`):

1. **Home (`/`):**
   - Tab order verified: `Skip to main content` → `Lucent` logo → `Home` → `Results` → `Toggle color theme` → `#audit-url` input → `Run audit` button → `Health` footer link.
2. **Results (`/results`):**
   - Populated with a 2-page `AuditResult` in `sessionStorage`.
   - Zero horizontal overflow (`overflowX: false`), 5 expandable `<details>` check cards accessible via `Enter`/`Space`, `CLS = 0`.
3. **AI Summary (`/results/ai-summary`):**
   - Focused `"What should I fix first?"` starter button → pressed `Enter` → input populated with `"What should I fix first?"`.
   - Pressed `Enter` in `#chat-input` → `Stop` button became visible (`STOP_BTN_VISIBLE: true`) → focused `Stop` button and pressed `Enter` → stream stopped and `#chat-input` immediately re-enabled (`INPUT_DISABLED_AFTER_STOP: false`).

---

## 4. Before / After Screenshots (Mobile 390×844)

> Captured while the project was still titled "SEO Audit Dashboard"; it was
> renamed **Lucent** before the production release. The images are kept as-is
> because they are the evidence for the fixes above — the current UI is
> shown in [README.md](README.md#screenshots) and
> [`docs/screenshots/`](docs/screenshots/).

### Home (`/`)
| Before | After |
|---|---|
| ![Before Home](docs/audit/before-home-mobile.png) | ![After Home](docs/audit/after-home-mobile.png) |

### Results Dashboard (`/results`)
| Before | After |
|---|---|
| ![Before Results](docs/audit/before-results-mobile.png) | ![After Results](docs/audit/after-results-mobile.png) |

### AI Summary (`/results/ai-summary`)
| Before | After |
|---|---|
| ![Before AI Summary](docs/audit/before-ai-summary-mobile.png) | ![After AI Summary](docs/audit/after-ai-summary-mobile.png) |

---

## 5. Verification

- `npm run lint` — passed (`0` errors; warnings are pre-existing unused-variable notices).
- `npm test` — `13/13` test files passed (`56/56` tests).
- `npm run test:coverage` — components `69.03%` statements (`>= 50%` target); summary in [`docs/audits/coverage-2026-12-16.txt`](docs/audits/coverage-2026-12-16.txt).
- `npm run build` — passed (TypeScript included).
- `npx tsc --noEmit` — passed (`0` errors).

---

## 6. Cross-Browser Pass (Production)

Run against `https://lucent-audit.vercel.app` with
[`scripts/cross-browser-check.mjs`](scripts/cross-browser-check.mjs)
(`npm run verify:browsers`). The script seeds a representative audit in
`sessionStorage`, then checks each engine for: page title, visible `h1`,
results dashboard contents (score, technical checks, page speed), the chat
input on `/results/ai-summary`, mobile nav opening, zero horizontal
overflow, and **zero console errors or page exceptions**.

| Engine | Version | Home | Results | AI summary | Mobile nav | Console |
|---|---|---|---|---|---|---|
| Chromium (Chrome/Edge) | 153 | ✅ | ✅ | ✅ | n/a | clean |
| Firefox | 155 | ✅ | ✅ | ✅ | n/a | clean |
| WebKit (Safari engine, desktop) | 26.6 | ✅ | ✅ | ✅ | n/a | clean |
| WebKit + iPhone 15 profile | 26.6 | ✅ | ✅ | ✅ | ✅ | clean |

**Honest caveat:** Safari and mobile Safari were verified through
Playwright's WebKit builds — the same engine as Safari, but not a physical
Apple device and not the exact iOS version string. This is engine coverage;
it is not a substitute for a real iPhone smoke test.

One real defect came out of this pass: Firefox logged a CSP violation on
every route because Zod's feature probe calls `new Function("")` inside a
`try/catch`. The console is clean now that the probe is disabled
(`lib/zod-config.ts`) — the CSP itself was not weakened.

---

## 7. Production Evidence (2026-12-15 – 2026-12-16)

These are the final production runs against
`https://lucent-audit.vercel.app`, captured as reports and screenshots and
kept in `docs/audits/`.

### Lighthouse

Clean runs against production with **Lighthouse 13.8.0**, **mobile preset**
(`formFactor: mobile`, 412×823 screen emulation, simulated throttling — the
emulated device and throttling method are recorded inside each report). The
`/results` and `/results/ai-summary` runs used a representative audit seeded
into `sessionStorage` (same fixture as `scripts/cross-browser-check.mjs`) so
the pages render without spending PageSpeed or Gemini quota.

| Route | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Report |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` | **100** | **100** | **100** | **100** | 0.9 s | 0.9 s | 60 ms | 0 | [`2026-12-16-home.html`](docs/audits/lighthouse/2026-12-16-home.html) |
| `/results` | **95** | **100** | **100** | **100** | 0.8 s | 1.5 s | 270 ms | 0.025 | [`2026-12-16-results.html`](docs/audits/lighthouse/2026-12-16-results.html) |
| `/results/ai-summary` | **97** | **100** | **100** | **100** | 0.8 s | 1.3 s | 190 ms | 0 | [`2026-12-16-ai-summary.html`](docs/audits/lighthouse/2026-12-16-ai-summary.html) |

An earlier clean DevTools run on `/` (no extensions loaded) also scored
100 / 100 / 100 / 100 and is kept as a screenshot:

![Lighthouse 100 across all four categories on the production home page](docs/audits/lighthouse/2026-12-15-home.png)

The earlier "89" run was discarded after inspection showed browser-extension
scripts injected into the page (`chrome-extension://` requests, 118 KiB of
"unminified JS" that was all extension code, and a 14,310 ms LCP render
delay alongside a 50 ms TTFB) — not a property of this app. Run Lighthouse
with a clean profile (`npx lighthouse <url> --chrome-flags="--headless=new"`)
or PageSpeed Insights.

### WAVE

WAVE Web Accessibility Evaluation Tool, production URLs, desktop browser:

| Route | Errors | Contrast errors | Alerts | AIM score | Screenshot |
|---|---:|---:|---:|---:|---|
| `/` | 0 | 0 | 2 | 10/10 | [`wave/2026-12-15-home.png`](docs/audits/wave/2026-12-15-home.png) |
| `/audit/loading` (fetching speed) | 0 | 0 | 1 | 10/10 | [`wave/2026-12-15-audit-loading-progress.png`](docs/audits/wave/2026-12-15-audit-loading-progress.png) |
| `/audit/loading` (compiling report) | 0 | 0 | 1 | 10/10 | [`wave/2026-12-15-audit-loading-compiling.png`](docs/audits/wave/2026-12-15-audit-loading-compiling.png) |
| `/results` | 0 | 0 | 3 | 10/10 | [`wave/2026-12-15-results.png`](docs/audits/wave/2026-12-15-results.png) |
| `/results/ai-summary` | 0 | 0 | 2 | 10/10 | [`wave/2026-12-15-ai-summary.png`](docs/audits/wave/2026-12-15-ai-summary.png) |

**Reading the alerts:** WAVE errors are WCAG failures; alerts are
best-practice hints that need human judgement. The alerts here are
redundant links (the logo and the "Home" link both point to `/`) and a
possible heading-level hint on the results screens. They are known and
intentional — no WCAG A/AA errors and no contrast failures on any audited
route.

### Test coverage

`npm run test:coverage` (Vitest + `@vitest/coverage-v8`): **13/13 files,
56/56 tests pass**; `components/` is at **69.03% statements** — 13 of the
14 components have direct tests (only `step-progress.tsx` is untested).
Full table: [`docs/audits/coverage-2026-12-16.txt`](docs/audits/coverage-2026-12-16.txt).
