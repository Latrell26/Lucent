# Deployment Checklist & Runbook

**Product:** Lucent — https://lucent-audit.vercel.app
**Host:** Vercel (Fluid compute, connected to `Latrell26/Lucent`, `main` = Production)
**Checklist run:** 2026-12-15 / 2026-12-16
**Sign-off:** see the bottom of this file.

This is the checklist used for the production ship, kept current so the next
deploy has a repeatable path, a rollback that is already known to work, and a
short list of what to watch.

---

## 1. Pre-deploy checklist

Marked items were verified before the current production deployment. Anything
unchecked must be done before the next deploy.

### Code and build
- [x] `npm run lint` — 0 errors.
- [x] `npm test` — 13 files, 56 tests pass.
- [x] `npm run test:coverage` — components 69.03% statements (target ≥ 50%).
- [x] `npm run build` — passes locally and on Vercel (TypeScript included).
- [x] `npm run test:e2e` — mocked home → audit → results → AI summary flow passes.
- [x] CI on `main` is green (lint, build, unit tests, E2E) for the shipped commit.
- [x] `vercel.json` checked: `fluid: true`, `/api/audit` `maxDuration: 300`,
      `/api/chat` `maxDuration: 60`, `supportsCancellation: true`.

### Environment variables (Vercel → Project → Settings → Environment Variables)
- [x] `GEMINI_API_KEY` — set for **Production**, marked sensitive.
- [x] `GOOGLE_PAGESPEED_API_KEY` — set for **Production**, marked sensitive.
- [x] No secrets in the repo; `.env.local` is gitignored and `.env.example` lists
      names only.

> Sensitive Vercel variables cannot be read back through the dashboard, CLI, or
> API. If the Preview environment needs them, paste the key values in again
> rather than copying from Production.

### Production smoke tests (against the deployed URL)
- [x] Home loads and the audit form accepts a real public domain.
- [x] Audit completes and the results dashboard shows a score, checks, and
      speed metrics (or an explicit "N/A" with a reason).
- [x] AI summary streams a plain-language answer; follow-up chat works.
- [x] `comparePages` tool returns a chart for "which page is weakest?"-style
      questions.
- [x] Malformed `/api/chat` payload returns **400**, not **500** (verified
      live 2026-12-16).
- [x] Oversized request bodies return **413**; rapid requests return **429**
      (verified live 2026-12-16: 35 rapid chat requests → 30×400 then 5×429).
- [x] Security headers present (CSP, HSTS, `X-Frame-Options: DENY`,
      `nosniff`, `strict-origin-when-cross-origin` referrer policy, permissions
      policy) — verified live 2026-12-16.
- [x] `/health` and `/api/health` return **404** in production (dev-only routes).
- [x] Cross-browser pass (`npm run verify:browsers`): Chromium, Firefox,
      WebKit desktop, and iPhone 15 WebKit — clean console, no horizontal
      overflow.
- [x] Lighthouse mobile (clean profile, all three routes): `/` 100/100/100/100,
      `/results` 95/100/100/100, `/results/ai-summary` 97/100/100/100
      (Performance / Accessibility / Best Practices / SEO).
- [x] WAVE on `/`, `/audit/loading`, `/results`, `/results/ai-summary`:
      0 errors, 0 contrast errors. Evidence in [`AUDIT.md` §7](./AUDIT.md#7-production-evidence-2026-12-15--2026-12-16).

### Accounts and domain
- [x] Vercel project is named `lucent` (renamed from `abc` before launch).
- [x] Production URL `https://lucent-audit.vercel.app` is the one linked from
      the README.
- [x] Old aliases still resolve but are not linked anywhere. No custom domain
      is in scope for the capstone.

---

## 2. Failure modes and designed responses

Every external dependency can fail; each one degrades to a visible state rather
than a blank page or a stack trace.

| What fails | What the user sees | What still works | Where it is handled |
|---|---|---|---|
| Gemini key missing / quota exhausted | Friendly error in the chat panel; retry card | Audit, score, dashboard, recommendations | `app/api/chat/route.ts` (`friendlyError`), `components/chat.tsx` |
| PageSpeed key missing / quota / timeout | Speed score shows "N/A" with a reason; technical checks still run | Technical checks, deterministic score from checks | `lib/psi.ts`, `app/api/audit/route.ts` |
| Audit runs past its time budget (~290 s) | Remaining pages report "checks-only" with a reason | Scraped pages and checks complete; no whole-run crash | `AUDIT_BUDGET_MS` in `app/api/audit/route.ts` |
| Page cannot be scraped (blocked, 404, timeout) | Page marked failed with its reason; other pages still scored | Other pages, partial score | `app/api/audit/route.ts` |
| Every page fails | Dedicated total-failure screen | Retry with a new URL | `failureAuditResult` in `lib/audit-storage.ts`, `app/results/error.tsx` |
| Malformed chat payload | `400` with a plain message | — | `lib/audit-validation.ts` |
| Request body too large | `413` | — | `lib/security.ts` |
| Rate limit hit | `429` ("wait a minute") | — | `checkRateLimit` in `lib/security.ts` |
| Private/loopback URL submitted | Rejected before fetch (SSRF guard) | — | `lib/security.ts` |
| Client-side render error on a route | Route error view with "Try again" + link home | Rest of the app | `components/route-error-view.tsx`, `app/**/error.tsx` |

---

## 3. Rollback

Vercel keeps every deployment addressable, so rollback does not require a
rebuild. Choose based on what broke.

### Option A — instant rollback (preferred; under a minute)
1. Open Vercel → project **lucent** → **Deployments**.
2. Find the last deployment known to be healthy (the one before the bad
   change; they are listed newest-first with commit messages).
3. Open its `⋯` menu → **Promote to Production** (or **Instant Rollback**).
4. Confirm `https://lucent-audit.vercel.app` serves the older deployment by
   re-running the smoke tests below.

This changes only the production alias. No code is reverted in git yet.

### Option B — revert in git (when the bad code must leave `main`)
1. `git revert <bad-commit>` (use a merge commit revert if the change spanned
   several commits).
2. Push to `main`. Vercel auto-deploys the revert; wait for CI and the deploy
   to go green.
3. If the deploy itself is broken, use Option A immediately and let the revert
   deploy settle afterwards.

### Rollback verification (always run after either option)
- [ ] Home page loads and a live audit completes.
- [ ] `/results` renders a seeded result and `/results/ai-summary` streams.
- [ ] `POST /api/chat` with a malformed body returns `400` (not `500`).
- [ ] `npm run verify:browsers` reports zero console errors on all engines.

### Database / data rollback
None needed: there is no database and no persistence. Audit results live only
in the user's `sessionStorage`. Rolling back the app cannot lose user data.

---

## 4. Monitoring and what to watch

There is no paid APM on this project. What is available in Vercel is enough for
this scale, provided the logs are read as a set:

| Signal | Where to look | Normal | Act when |
|---|---|---|---|
| Function errors (5xx) | Vercel → project → **Logs** → filter `status:500` (or Runtime Logs) | 0 | Any sustained 5xx — check the handler, usually a provider or validation gap |
| `/api/audit` duration | Logs, `POST /api/audit` entries | 30–180 s for a 10-page run; under 300 s cap | Runs hitting the 290 s budget often → PSI slowness or larger sites than expected |
| `/api/chat` duration | Logs, `POST /api/chat` | 1–15 s to first token | Timeouts near 60 s → Gemini quota/latency; consider the `flash-lite` model id |
| Rate-limit rejections (`429`) | Logs, count of `429` responses | Rare, isolated | Sustained 429s from one IP → abuse; from many IPs → limit too tight |
| Provider failures | Logs + user-visible "N/A" / chat error states | Occasional | Spikes → check AI Studio and Google Cloud console quotas |
| Cold starts / latency | Vercel **Observability** (if enabled on the plan) | Short | Consistently slow first request → check Fluid region placement |

**What this does *not* cover:** the in-memory rate limiter is per serverless
instance, so it cannot be inspected globally, and there is no alerting or
uptime probe. For a capstone on free tiers that is an accepted limitation,
listed in `README.md` and `SPEC.md`. The first upgrade for real traffic would
be an uptime check on `/` plus a shared rate-limit store (Upstash/Redis).

### After-deploy monitoring window
For the first hour after a deploy: watch Logs for 5xx, run one real audit and
one chat turn, confirm `/` still returns 200 and CSP headers are intact.

---

## 5. Deploy procedure (next time)

1. PR or direct commit to `main` (Conventional Commits).
2. Wait for GitHub Actions **CI** to pass: lint → build → unit tests → E2E.
3. Vercel builds a preview for the push; confirm the preview URL loads.
4. Production deploys automatically on green `main`. (For a manual deploy:
   `npx vercel --prod` from a clean tree.)
5. Run the smoke tests from §1 against `https://lucent-audit.vercel.app`.
6. If anything fails, use §3 Rollback — do not debug on production.
7. For UI-affecting changes, re-run Lighthouse and WAVE and update `AUDIT.md` §7
   with the new dated evidence.

---

## 6. Sign-off

I reviewed this checklist, the rollback procedure, and the monitoring notes,
and I am signing off on the production launch of Lucent.

**Name:** ______________________________

**Date:** ______________________________

**Signature:** ______________________________
