# Lucent

**Plain-language SEO audits for people who don't speak SEO.**

Lucent scans a website's key pages, scores their technical SEO health and mobile speed with reproducible rules, and uses an AI assistant to explain what to fix — and why — in language a small-business owner can act on.

**[Live demo → lucent-audit.vercel.app](https://lucent-audit.vercel.app)**

[![CI](https://github.com/Latrell26/Lucent/actions/workflows/ci.yml/badge.svg)](https://github.com/Latrell26/Lucent/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](./LICENSE)

## Screenshots

| Home | Results dashboard |
|---|---|
| ![Lucent home page](./docs/screenshots/home-desktop.png) | ![Audit results dashboard](./docs/screenshots/results-desktop.png) |
| **AI summary and chat** | **Mobile (iPhone 15 / WebKit)** |
| ![AI summary chat with a streamed answer](./docs/screenshots/ai-summary-desktop.png) | ![Mobile home page](./docs/screenshots/home-mobile.png) |

## What it does

1. **Discover** — submits a domain, reads `sitemap.xml` (then `robots.txt`, then the submitted URL), and picks up to 10 shallow pages.
2. **Audit** — parses each page's static HTML with Cheerio for title tags, meta descriptions, heading structure, alt text, and canonical tags, then asks Google PageSpeed Insights for the mobile performance score and four lab metrics (FCP, LCP, TBT, CLS).
3. **Score** — a deterministic rule-based engine turns those findings into a 0–100 score before any AI call. The dashboard renders immediately.
4. **Explain** — a Gemini-powered assistant streams a plain-language summary, answers follow-up questions grounded in the audit, and can rank pages with the `comparePages` tool (rendered as a chart, not a wall of text).

The dashboard is honest about partial results: failed pages say why, missing speed data says "N/A" with a reason, and a total failure gets its own screen. No fabricated scores.

For the product spec — target user, core flow, and non-goals — see [SPEC.md](./SPEC.md). The visual system is documented in [DESIGN.md](./DESIGN.md).

## Quick start

**Requirements:** Node.js **20.9+** (Next.js 16's minimum) and npm.

```bash
git clone https://github.com/Latrell26/Lucent.git
cd Lucent
npm install
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local
# add your API keys to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), enter a public domain, and run an audit.

**No API keys yet?** The app still runs: technical checks and the UI work, speed shows "N/A" with a reason, and the chat shows its designed error state instead of crashing.

### Environment variables

| Variable | Required | Used by | Where to get it |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes, for AI summary/chat | `app/api/chat/route.ts`, `lib/ai/chat-config.ts` | [Google AI Studio](https://aistudio.google.com/app/apikey) — free tier. Without it the rest of the audit still works; the chat shows a designed error. |
| `GOOGLE_PAGESPEED_API_KEY` | Yes, for speed scores | `lib/psi.ts` | [Google Cloud Console](https://console.cloud.google.com/) → enable **PageSpeed Insights API** → create an API key. Without it, technical checks still run and speed reports why it is missing. |
| `PSI_BASE_URL` | No | `lib/psi.ts` | Override for tests or a mock. Defaults to the official PageSpeed Insights v5 endpoint; a typo is normalized defensively. |

`.env.local` is gitignored. Never commit keys. On Vercel, add the same variables under **Project → Settings → Environment Variables** for the Production environment, then redeploy.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server with hot reload |
| `npm run build` | Production build (also runs TypeScript) |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/component tests (56 tests, 13 files) |
| `npm run test:coverage` | Same run with a v8 coverage table (components 69%) |
| `npm run test:e2e` | Playwright end-to-end test (starts the dev server; mocks `/api/audit`) |
| `npm run verify:browsers` | Cross-browser smoke pass over the deployed URL (Chromium, Firefox, WebKit, iPhone 15 WebKit). Needs `npx playwright install firefox webkit` once. |

## How it works

```text
Browser
  /                        URL form + illustrative preview
  /audit/loading           POST /api/audit, then store the result in sessionStorage
  /results                 dashboard: score, checks, speed, priority fixes
  /results/ai-summary      streaming assistant + recommendations
        │
        ▼
Next.js route handlers
  POST /api/audit   rate limit → SSRF/DNS checks → discovery → Cheerio + PSI
                    → deterministic scoring → JSON (no persistence)
  POST /api/chat    rate limit → body cap → validate audit payload
                    → streamText(Gemini) + comparePages server tool
        │
        ▼
External services: Google PageSpeed Insights API, Gemini API
```

There is no database. The audit result travels from the audit route to the dashboard through `sessionStorage` (`lib/audit-storage.ts`), then back to the chat route in the request body. Refreshing or sharing a URL does not resurrect an old audit — that is a deliberate scope decision, not an oversight.

### Module map

| File | Responsibility |
|---|---|
| `app/api/audit/route.ts` | The audit pipeline: validation, discovery, batching, time budget, scoring |
| `app/api/chat/route.ts` | Streaming chat endpoint; rate/body limits; audit validation |
| `lib/scrape.ts` | Cheerio HTML parsing and the five technical checks |
| `lib/psi.ts` | PageSpeed Insights client: metrics, timeouts, retries, failure reasons |
| `lib/security.ts` | SSRF/DNS guards, redirect-safe fetch, byte caps, rate limiter, client IP |
| `lib/audit-types.ts` | Shared types and score/status tone helpers |
| `lib/audit-storage.ts` | API response → dashboard model mapping + `sessionStorage` bridge |
| `lib/audit-validation.ts` | Structural guard for chat payloads (returns 400, never 500) |
| `lib/ai/chat-config.ts` | Gemini provider, model id, system prompt |
| `lib/ai/compare-pages.tool.ts` | `comparePages` tool: schema, ranking rules, error contract |
| `components/*` | Dashboard, charts, chat, forms, error states |
| `lib/zod-config.ts` | Disables Zod's eval probe (strict CSP, quiet Firefox console) |
| `scripts/cross-browser-check.mjs` | Cross-browser smoke pass over the deployed URL |

## What it checks and how scoring works

| Check | Pass | Partial | Fail |
|---|---|---|---|
| Title tag | Present, sensible length | Present but too short/long or duplicated | Missing |
| Meta description | Present, sensible length | Present but too short/long | Missing |
| Heading structure | Exactly one `h1`, logical order | Multiple `h1`s or skipped levels | No headings |
| Alt text | All images described | Some images missing alt text | All missing (or no images treated as N/A) |
| Canonical tag | Present and self-referencing | Present but points elsewhere | Missing |

**Per-page score:** the PageSpeed performance score when available; otherwise the page's own check pass rate × 100. **Site-wide score:** 60% average PageSpeed score + 40% check pass rate. If PageSpeed fails, the check rate alone is used; if every page fails, the score is `-1` and the dashboard shows the total-failure state. The formulas live in `app/api/audit/route.ts` and are covered by unit tests — the AI never computes or changes a score.

## AI assistant and the `comparePages` tool

- **Model:** `gemini-2.5-flash` on the free tier, via the Vercel AI SDK. The provider, model id, and system prompt live in `lib/ai/chat-config.ts` so a provider swap is a one-file change.
- **Grounding:** the audit JSON is sent with each chat request and injected into the system prompt. The assistant is told to stay inside the audit and to explain issues in plain language.
- **Streaming:** `streamText` → `toUIMessageStream` → `createUIMessageStreamResponse`; the client renders tokens as they arrive and can cancel the request.
- **Cost/size guard:** 30 chat requests per minute per IP, 50 messages per conversation, 512 KB request cap, and at most 3 model steps per turn.
- **Errors:** provider quota/key errors are mapped to friendly copy (`friendlyError`), never leaked to the client.

### The system prompt and why it is shaped this way

The prompt lives in `buildSystemPrompt()` in
[`lib/ai/chat-config.ts`](./lib/ai/chat-config.ts). Core rules:

```text
You are the AI assistant for an SEO audit dashboard. Your audience is a
small-business owner or non-technical site owner who does not know SEO
jargon.

Style rules:
- Always use plain, friendly language and avoid jargon.
- When you mention an issue, explain what it means AND what to do next.
- Be honest and specific, and ground every answer in the audit data below.
- If asked something outside the audit, say you can only discuss the audit.
- Use short paragraphs and lists; never use markdown headers.
```

Then the actual audit is injected as structured text (`Site audited`,
`Overall SEO score`, `Page speed score`, every check with its status and
verdict, every speed metric), followed by:

```text
Write your summary as if explaining it to a friend: start with the big
picture, call out the top issues, then list the most important fixes in
order. Keep the summary under 250 words.
```

Why these choices:

- **Plain language is a rule, not a hope.** The target user is a
  small-business owner, so jargon is explicitly banned and every issue must
  come with its meaning and a next step.
- **Grounded in the real audit.** Numbers come from the deterministic score
  engine; the model is only allowed to explain them, and it is told to stay
  inside the audit. Scores never come from the model.
- **Short and scannable.** Bullets over markdown headers, under 250 words for
  the first summary — the dashboard already carries the detail.
- **One tool, not five.** `comparePages` is the only tool because page
  comparison is the one question the model cannot answer from a flat list
  without arithmetic mistakes. Everything else is either already in the
  prompt (site summary, individual checks) or out of scope. The tool takes
  one `metric` field and returns a ranked list, so the model's job stays
  "pick the metric, then explain the chart" rather than "write a crawler".
- **One file to swap providers.** Provider, model id, and prompt live in
  `lib/ai/chat-config.ts`; changing models is a one-file edit.

### `comparePages`

Server-side tool the assistant calls for page-comparison questions
("which page has the worst heading structure?"). Defined in
[`lib/ai/compare-pages.tool.ts`](./lib/ai/compare-pages.tool.ts), wired into
[`app/api/chat/route.ts`](./app/api/chat/route.ts).

**Input schema** (Zod — one field, kept small on purpose):

```ts
{ metric: "score" | "pageSpeed" | "titleTag" | "metaDescription"
  | "headingStructure" | "altText" | "canonicalTag" }
```

**Return shape** (`ComparePagesOutput`):

```ts
{
  metric: /* the requested metric */,
  ranking: [{ url, value, issues, overallScore }], // best-first for scores, worst-first for checks
  bestUrl: string,
  worstUrl: string,
  skippedCount: number, // pages excluded (failed to audit)
}
```

- Numeric metrics (`score`, `pageSpeed`) rank by that value, best first;
  pages with a failed speed fetch (`-1`) sort last.
- Check metrics rank by issue count in that category (`fail` = 2,
  `partial` = 1, `pass` = 0); ties break by overall score, lowest first.
- `execute` reads only the per-page data already in the request (`pages`
  on the audit payload) — no re-scraping, no external calls.

**Error contract:** `execute` throws when there is nothing to rank (no
per-page data, or no successful pages). The SDK surfaces that as the tool
part's `output-error` state, rendered in the chat as a designed retry card —
never a crash.

**Rendered states** (see `ComparePagesToolView` in
[`components/chat.tsx`](./components/chat.tsx)):

| Tool part state | What the user sees |
|---|---|
| `input-streaming` | "Checking pages…" pulse — the model is deciding on arguments |
| `input-available` | Chip naming the chosen metric ("Comparing pages by …") |
| `output-available` | [`PageComparisonChart`](./components/page-comparison-chart.tsx) (Recharts horizontal bars + best/worst captions) |
| `output-error` | Designed error card with the failure reason and a "Try again" button |

## Production behavior and hardening

The live deployment is on Vercel Fluid compute (`vercel.json`). The audit route has `maxDuration: 300` and an internal ~290 s budget with an absolute stop at ~294 s; the chat route has `maxDuration: 60`.

- **Page cap:** 10 pages per audit, discovered by depth and capped again after prioritization.
- **Time-budget degradation:** PageSpeed timeouts shrink as the budget runs down. If time runs out, remaining pages still get their technical checks and report "checks-only" with a reason instead of the whole run dying. A page only fails if it cannot be scraped at all.
- **Rate limits:** 5 audits/min and 30 chat requests/min per client IP. The limiter is in-memory and therefore per serverless instance — a best-effort guard against casual abuse, not a distributed quota. A shared store (Upstash/Redis) is the upgrade path.
- **Request caps:** 64 KB for `/api/audit`, 512 KB for `/api/chat`, 2 MB per scraped page. Oversized bodies get `413`.
- **SSRF protection:** every URL — including each redirect hop — is resolved and rejected if it points at loopback, link-local, private, CGNAT, multicast, or reserved ranges. Scrapes are limited by bytes and time.
- **Client IP:** `x-real-ip` (set by Vercel) wins; otherwise the last `X-Forwarded-For` hop is used, so a spoofed first hop cannot bypass the limiter.
- **Chat payload validation:** the audit object is structurally validated before it reaches the system prompt (`400` on malformed data, not `500`).
- **Security headers:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, strict referrer policy, and a restrictive permissions policy (`next.config.ts`).
- **Dev-only routes:** `/health` and `/api/health` return 404 in production.

Cross-browser pass on the production URL: **Chromium, Firefox, WebKit (Safari engine), and iPhone 15 WebKit** — home, results dashboard, AI summary, mobile navigation, and no horizontal overflow. Safari was verified through WebKit rather than a physical Apple device; that limitation is stated here on purpose.

## Testing and accessibility

- **Unit/component:** 56 tests across 13 Vitest files — security guards, body caps, audit validation, scraping, the tool's ranking rules, charts, chat states, the audit form, navigation, and error views.
- **Coverage:** `npm run test:coverage` puts `components/` at **69% statements** (target ≥ 50%); 13 of 14 components have direct tests. Summary saved in [`docs/audits/coverage-2026-12-16.txt`](./docs/audits/coverage-2026-12-16.txt).
- **End-to-end:** Playwright drives the home → audit → results → AI summary flow with a mocked audit API (`e2e/audit-flow.spec.ts`).
- **CI:** GitHub Actions runs lint, build, unit tests, and E2E on every push to `main`.
- **Accessibility and performance:** clean mobile Lighthouse runs on production score **100 / 95 / 97** Performance on `/`, `/results`, `/results/ai-summary` (100 Accessibility, Best Practices, SEO on all three); WAVE shows **0 errors and 0 contrast errors** on `/`, `/audit/loading`, `/results`, and `/results/ai-summary`. Scores, report files, evidence images, and the keyboard/chat accessibility pass are in [AUDIT.md](./AUDIT.md) (final evidence in §7); the visual rules are in [DESIGN.md](./DESIGN.md).
- **Deployment:** the pre-deploy checklist, failure modes, rollback steps, and monitoring notes are in [DEPLOYMENT.md](./DEPLOYMENT.md). The end-of-internship write-up is in [REFLECTION.md](./REFLECTION.md).

## Decisions and trade-offs

| Decision | Why | Cost |
|---|---|---|
| **Code scores, AI explains** | Scores must be reproducible and instant; an LLM must never invent a number | AI cannot adjust a score, even when it disagrees |
| **No database** | The MVP is a single-session tool; avoiding persistence removes accounts, schema, and privacy surface | No history, sharing, or trends; refresh starts over |
| **Gemini free tier + one-file model swap** | Zero cost for a capstone, and free-tier quotas are predictable | Strict rate limits; provider outages surface as designed errors |
| **Bounded 10-page audit** | PageSpeed lab runs are slow and cost quota; a bounded run always finishes | Not a full-site crawler; deep pages may be missed |
| **Static HTML only (Cheerio)** | Fast, deterministic, no browser farm | Client-rendered content can look "missing" to the checks; PSI still measures it |
| **In-memory rate limiter** | No extra infrastructure or account for the MVP | Per-instance, not a global quota |
| **Single-page UI on top of a multi-page API** | The final flow was scoped to one submitted URL for clarity | The API still supports 10 pages and manual URLs |
| **Zod JIT-less mode** | Strict CSP + Firefox prints a console error for Zod's eval probe | Slightly slower schema parsing on a one-field schema |

## How AI built this

This project was built during a FlyRank AI internship with **AI as the primary implementer** and a human setting scope, reviewing, and shipping. Where a claim can be anchored to a commit or a doc in this repo, it is — check it rather than trust the summary.

**Tooling**
- **OpenCode** (terminal coding agent) was the main harness. [`opencode.jsonc`](./opencode.jsonc) pins **DeepSeek V4.1 Flash Free** with a custom `medium` reasoning variant and defines `frontend` and `backend` subagents with narrow briefs, so UI and API work did not fight over one context.
- Skills used during the build included **test-driven development**, **accessibility auditing**, **security hardening**, **code review**, and a **launch checklist**. The `.github/agents` and `.github/skills` folders hold the Impeccable design-review agents and hook used for the visual system.
- The feedback loop was the running app, not the model's opinion: Playwright, Lighthouse, real requests against the deployed URL, and the test suite. Every "verified" claim in this README came from executing something.

**What the AI wrote**
- The Next.js scaffold, both API routes, the Cheerio checks, the PageSpeed client, the Gemini streaming chat, `comparePages`, the dashboard components, the error states, the tests, and most of the docs — including `SPEC.md`, `DESIGN.md`, and `AUDIT.md`.
- Most of the final hardening pass: chat payload validation, body caps, IP resolution, the Zod CSP fix, and the regression tests that lock them in.

**What the human did**
- Set scope and made the cuts: multi-page status tracking, the 3D visualization, and persistence were removed or deferred (see "Out of Scope" in `SPEC.md`). Scope calls are what an agent is worst at.
- Owned the accounts and the risk: the Vercel project, the API keys, and the decision to ship. In the final phase the agent ran the deploys and QA steps the human approved.
- Reviewed output and pushed back when the work over-built or drifted. The design system in `DESIGN.md` and the accessibility fixes in `AUDIT.md` §2 came out of that review loop, not a one-shot generation.

**What the AI got wrong (and what caught it)**
- A duplicate `export default` in the health page broke the build (`7f68e56`); `npm run build` caught it, not review.
- `/api/chat` trusted any object with the right top-level keys. A payload whose checks lacked `status` crashed `status.toUpperCase()` into a **500**. Found by posting a realistic payload to the deployed route; fixed with a structural validator that returns **400**, plus unit tests (`5248acc`).
- The rate limiter trusted the first `X-Forwarded-For` entry, which a client controls. Same commit: prefer Vercel's `x-real-ip`, otherwise the last hop.
- Zod's feature probe calls `new Function("")` inside a `try/catch`. Firefox still logged a CSP violation on every route (`1e8e6c8`). Only the cross-browser pass found it — Chromium was clean.
- The first accessibility pass put white text on `#059669` at **3.77:1**, below WCAG AA. Fixed in `52a28e3` and recorded in `AUDIT.md` §2A.

The pattern: the agent was reliable at producing volume and unreliable at noticing when a shortcut was a bug. Tests, a real deployment, and a second browser engine are what turned that into working code.

If you are reviewing this as an internship artifact: the interesting part is not that an LLM can write a Next.js app. It is that the project has a **deterministic core**, **explicit failure states**, **tests around the risky paths**, and a **deployed URL** — the things that make AI-written code reviewable.

## Limitations

- The rate limiter is per serverless instance (see above).
- Static HTML only; JavaScript-rendered content may be missed by the technical checks.
- PageSpeed and Gemini free-tier quotas can fail independently; both degrade to designed states rather than crashing.
- No persistence, accounts, audit history, or export.
- Safari coverage is WebKit-based, not a physical Apple device.
- The UI audits the submitted URL; the API supports up to 10 discovered pages, but the final flow intentionally presents one page.

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| "The Gemini API key isn't configured" | `GEMINI_API_KEY` missing from `.env.local`; restart `npm run dev` after adding it |
| Speed shows "N/A" with a reason | `GOOGLE_PAGESPEED_API_KEY` missing/invalid, quota exhausted, or the audit hit its time budget. Technical checks still ran |
| `429` from `/api/audit` or `/api/chat` | Per-IP rate limit; wait a minute |
| Audit rejects `localhost` or a private URL | Intentional SSRF protection; audit a public site |
| PageSpeed 404 | A malformed `PSI_BASE_URL`; unset it or use the default endpoint |
| AI answer is slow | Free-tier Gemini latency; the stream starts as soon as the provider responds |

## Case studies

Write-ups of shipped work live in [`docs/case-studies/`](./docs/case-studies/),
one file per piece of work in three beats: problem, what I did, what came of
it. The steps for adding the next one are in
[`docs/case-studies/README.md`](./docs/case-studies/README.md); the next piece
named there is the multi-page results view. The context pack that keeps the
writing voice consistent is
[`docs/case-studies/context-pack.md`](./docs/case-studies/context-pack.md).

## Status and roadmap

Live and feature-complete for the internship scope. Deferred work (user accounts, audit history with Supabase, full-site crawling, competitor comparison, PDF export, shared rate limiting) is tracked in [SPEC.md](./SPEC.md). The repo is MIT licensed.

The structured portfolio entry that maps every ship requirement to its evidence is in [`docs/submission.md`](./docs/submission.md).
