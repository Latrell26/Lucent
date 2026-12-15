# Reflection

**Lucent — internship capstone**

The hardest part of shipping Lucent was not building the features. It was
learning to distrust anything I had not verified myself. The AI agent wrote
the API routes, the scraping checks, the chat UI, and the tests quickly, and
the app looked finished long before it was safe. Two moments made that clear.

First, I posted a realistic but malformed audit payload to the deployed
`/api/chat` route and got a **500**. The handler had trusted any object with
the right top-level keys, so a check without a `status` field crashed
`status.toUpperCase()`. That same review showed the rate limiter trusted the
first `X-Forwarded-For` entry — a value any client can set — which meant the
limit could be bypassed with one header. We added a structural validator that
returns `400`, switched to Vercel's `x-real-ip` (or the last forwarded hop),
and wrote regression tests for both. A test that only checks the happy path
would have missed it, and so would I from reading the code.

Second, Lighthouse told me my home page scored **89** on performance. I almost
started "optimizing" based on it. Then I read the report: the flagged
JavaScript came from `chrome-extension://` URLs, the 118 KiB of "unminified"
code was all browser extensions, and the report claimed a 14-second LCP
render delay with a 50 ms TTFB — an impossible combination for this page. I
re-ran Lighthouse in a clean profile and got **100** across all four
categories. The lesson: an audit number is evidence only if you read the
report and check the conditions it was captured under. The real accessibility
findings came from the same habit — reading the actual WAVE and axe output,
which is how I caught white text on `#059669` at 3.77:1, below WCAG AA, and
fixed it. The cross-browser pass found a Firefox-only CSP console error from
Zod's `new Function("")` probe that Chromium never showed.

If I did this again, I would slow down the parts where the AI looked most
confident. I would write the security boundaries — payload validation, IP
handling, SSRF checks — before the feature code, and I would test them
against the deployed URL, not only locally. I would also run the
cross-browser and Lighthouse checks earlier instead of treating them as a
final gate. Scope is the other thing I would repeat deliberately: cutting
multi-page status tracking, the 3D visualization, and persistence was what
let the remaining pieces actually reach production. A smaller product that
is live, tested, accessible, and has a rollback path taught me more than a
bigger one that stops at localhost.

What surprised me was how much of "shipping with AI" is review rather than
generation. The agent was reliable at producing volume and consistently
unreliable at noticing when a shortcut was a bug. The things that turned its
output into a product were boring and human: running the app, reading the
network tab, checking a second browser, posting bad input, and writing down
what happened so the next deploy is less of a gamble.
