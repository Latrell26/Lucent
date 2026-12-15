# Lucent — Ship It Portfolio Submission

**Project:** Lucent — plain-language SEO audits for people who don't speak SEO
**Live URL:** https://lucent-audit.vercel.app
**Repo:** https://github.com/Latrell26/Lucent
**Live since:** December 2026 (Vercel, `main` = Production)
**Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, Recharts, Cheerio, Google PageSpeed Insights API, Gemini 2.5 Flash via Vercel AI SDK, Vitest, Playwright

---

## Project brief

Small-business owners are told their site "needs SEO" but not what that means
or what to fix first. Lucent scans a website's key pages, scores technical SEO
health and mobile speed with deterministic rules, and uses an AI assistant to
explain the findings and the fixes in plain language. The score never comes
from the model — the AI only explains data a human can reproduce.

**Core flow:** submit a domain on `/` → `/audit/loading` calls `POST /api/audit`
→ `/results` shows score, technical checks, speed metrics, and prioritized
fixes → `/results/ai-summary` streams a plain-language summary and answers
follow-up questions, with a `comparePages` tool that ranks pages as a chart.

---

## Rubric evidence

| Requirement | Evidence | Link |
|---|---|---|
| **Live, functional app** | Production deployment on Vercel; audit, dashboard, and streaming chat all work against real public sites | https://lucent-audit.vercel.app |
| **README runnable in < 5 min** | Quick start (clone → install → two env vars → `npm run dev`), env table, architecture, scoring, decisions, troubleshooting | [`README.md`](../README.md) |
| **AI integration explained (prompt + why)** | Model (`gemini-2.5-flash`), system-prompt excerpt and rationale, grounding, one-tool design, cost/size guard, error mapping | [`README.md` → AI assistant](../README.md#ai-assistant-and-the-comparepages-tool), [`lib/ai/chat-config.ts`](../lib/ai/chat-config.ts) |
| **Tests exist and pass** | 13 Vitest files, 56 tests passing; 8 component test files; Playwright E2E critical flow; GitHub Actions CI runs lint, build, unit tests, E2E | [`docs/audits/coverage-2026-12-16.txt`](./audits/coverage-2026-12-16.txt), [`components/audit-form.test.tsx`](../components/audit-form.test.tsx), [`e2e/audit-flow.spec.ts`](../e2e/audit-flow.spec.ts) |
| **Coverage ≥ 50% of components** | **69.03%** statement coverage of `components/`; 13 of 14 components have direct tests | [`docs/audits/coverage-2026-12-16.txt`](./audits/coverage-2026-12-16.txt) |
| **Lighthouse ≥ 85 mobile (aim 90+)** | Clean mobile Lighthouse runs on production: `/` **100**, `/results` **95**, `/results/ai-summary` **97** Performance; **100** Accessibility, Best Practices, and SEO on all three | [`AUDIT.md` §7](./AUDIT.md#7-production-evidence-2026-12-15--2026-12-16), [`docs/audits/lighthouse/`](./audits/lighthouse/) |
| **axe / WAVE output as evidence** | WAVE on `/`, `/audit/loading` (×2 states), `/results`, `/results/ai-summary`: **0 errors, 0 contrast errors**, AIM 10/10 | [`AUDIT.md` §7](./AUDIT.md#7-production-evidence-2026-12-15--2026-12-16), [`docs/audits/wave/`](./audits/wave/) |
| **One concrete audit-driven improvement** | Fixed WCAG AA contrast failure: white text on `#059669` measured **3.77:1** (needs 4.5:1). Changed `--color-primary` to `#047857` (**5.48:1**), later the terracotta identity `#b83b1d` (also AA against white). Also fixed duplicate `aria-live`, a stuck Stop/action button, and form error semantics in the same pass | [`AUDIT.md` §2](./AUDIT.md), [`app/globals.css`](../app/globals.css), commit `52a28e3` |
| **Deployment checklist filled, with rollback + monitoring** | Pre-deploy checklist, failure-mode table, instant rollback + git revert steps, monitoring signals, sign-off block | [`DEPLOYMENT.md`](../DEPLOYMENT.md) |
| **1-page reflection** | Hardest / would do differently / surprised, drawn from real incidents | [`REFLECTION.md`](../REFLECTION.md) |
| **Case-study brief** | Next case named ("Multi-page results view", mid-Jan 2027), template, context pack, calendar reminder | [`docs/case-studies/README.md`](./case-studies/README.md) |

---

## What was built (short version)

- **Deterministic audit pipeline** — sitemap/robots discovery (up to 10 pages), Cheerio checks (title, meta description, headings, alt text, canonical), PageSpeed Insights metrics, rule-based scoring with a ~290 s budget and graceful degradation.
- **AI explanation layer** — streaming Gemini chat grounded in the audit JSON; `comparePages` server tool with a Zod schema, deterministic ranking, and designed tool states (loading, result chart, error card).
- **Hardening** — SSRF/DNS guards on every redirect hop, byte-capped scrapes, 64 KB/512 KB request caps (413), structural chat payload validation (400 instead of 500), `x-real-ip`-aware per-IP rate limits (429), strict CSP + security headers, Zod eval probe disabled for Firefox, dev-only `/health` routes returning 404 in production.
- **Accessibility** — skip link, 44 px targets, keyboard-only pass, `aria-live` fixes, WCAG AA contrast, dark/light theme, reduced-motion support.

## Hardening incidents (from the repo, checkable by commit)

| Incident | What caught it | Fix |
|---|---|---|
| Malformed chat payload crashed `status.toUpperCase()` → **500** | Real HTTP request to production | Structural validator → **400**, tests (`5248acc`) |
| Rate limiter trusted client-controlled first `X-Forwarded-For` hop | Code review of the same commit | Prefer `x-real-ip`, else last hop (`5248acc`) |
| Firefox logged a CSP violation on every route from Zod's `new Function("")` probe | Cross-browser pass (`npm run verify:browsers`) | Disable Zod eval probe, keep strict CSP (`1e8e6c8`) |
| White text on `#059669` at **3.77:1** | Lighthouse/axe accessibility audit | Darker primary at **5.48:1**, later terracotta (`52a28e3`) |
| Lighthouse reported **89** performance with extension scripts in the report | Reading the report details (118 KiB all extensions, impossible LCP) | Re-ran clean → **100 / 100 / 100 / 100** |

---

## Deliverables map

| File | Purpose |
|---|---|
| [`README.md`](../README.md) | Main artifact: demo, quick start, architecture, AI explanation, hardening, decisions, testing |
| [`AUDIT.md`](../AUDIT.md) | Accessibility/performance audit, fixes, cross-browser pass, final Lighthouse + WAVE evidence (§7) |
| [`DEPLOYMENT.md`](../DEPLOYMENT.md) | Filled deployment checklist, failure modes, rollback, monitoring, sign-off |
| [`REFLECTION.md`](../REFLECTION.md) | One-page reflection |
| [`docs/audits/`](./audits/) | Lighthouse screenshot, 5 WAVE screenshots, coverage summary |
| [`docs/case-studies/`](./case-studies/) | Case-study brief, template, context pack, next-case reminder |
| [`DESIGN.md`](../DESIGN.md), [`SPEC.md`](../SPEC.md), [`PRODUCT.md`](../PRODUCT.md) | Visual system, product spec, product summary |
| [`e2e/audit-flow.spec.ts`](../e2e/audit-flow.spec.ts) | Playwright happy-path test |

## Commands to reproduce the evidence

```bash
npm install
npm run lint
npm test                 # 13 files, 56 tests
npm run test:coverage    # components 69.03% statements
npm run build
npm run test:e2e         # requires Playwright browsers
npm run verify:browsers  # cross-browser pass against production
```
