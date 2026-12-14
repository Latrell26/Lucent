/**
 * Cross-browser smoke check for the deployed app.
 *
 *   npm run verify:browsers                       # against production
 *   QA_BASE_URL=http://localhost:3000 npm run verify:browsers
 *
 * Requires the browser binaries once: `npx playwright install firefox webkit`
 * (Chromium is already installed for the E2E suite).
 *
 * What it checks per engine: page title, visible h1, the results dashboard
 * (score, technical checks, page speed), the chat input on the AI summary
 * route, the mobile nav on the iPhone profile, horizontal overflow, and a
 * clean console. Exits non-zero if anything fails.
 */
import { chromium, firefox, webkit, devices } from "@playwright/test";

const BASE = process.env.QA_BASE_URL || "https://lucent-audit.vercel.app";

/**
 * A representative audit result. Seeded into sessionStorage so the results
 * and AI summary routes render without spending PageSpeed or Gemini quota.
 */
const AUDIT = {
  url: "https://example.com",
  overallScore: 68,
  pageSpeedScore: 100,
  totalPages: 1,
  aiSummary: "",
  checks: [
    {
      id: "titleTag",
      label: "Title Tag",
      status: "pass",
      verdict: "Title tag found: Example Domain",
      details: [],
    },
    {
      id: "metaDescription",
      label: "Meta Description",
      status: "fail",
      verdict: "No meta description found.",
      details: ["Add a 120-160 character description."],
    },
    {
      id: "headingStructure",
      label: "Heading Structure",
      status: "pass",
      verdict: "One H1 and a logical heading order.",
      details: [],
    },
    {
      id: "altText",
      label: "Alt Text",
      status: "partial",
      verdict: "1 of 2 images is missing alt text.",
      details: [],
    },
    {
      id: "canonicalTag",
      label: "Canonical Tag",
      status: "pass",
      verdict: "Canonical tag found: https://example.com",
      details: [],
    },
  ],
  psiMetrics: [
    { id: "fcp", label: "First Contentful Paint", value: "1.1s", score: 99 },
    { id: "lcp", label: "Largest Contentful Paint", value: "1.4s", score: 98 },
    { id: "tbt", label: "Total Blocking Time", value: "0ms", score: 100 },
    { id: "cls", label: "Cumulative Layout Shift", value: "0.002", score: 100 },
  ],
  recommendations: [
    {
      id: "metaDescription",
      severity: "high",
      title: "Add a meta description",
      body: "Search engines show this summary under your title. Without it, Google writes its own.",
      action: "Add a 120-160 character description inside <head>.",
    },
  ],
  pages: [
    {
      url: "https://example.com",
      status: "success",
      overallScore: 68,
      pageSpeedScore: 100,
      checks: {
        titleTag: "pass",
        metaDescription: "fail",
        headingStructure: "pass",
        altText: "partial",
        canonicalTag: "pass",
      },
    },
  ],
};

const errors = [];

function watch(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`${label} console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`${label} pageerror: ${err.message}`));
}

async function run(name, browserType, device) {
  const browser = await browserType.launch();
  const context = await browser.newContext(
    device ? { ...device } : { viewport: { width: 1440, height: 1000 } }
  );
  const page = await context.newPage();
  watch(page, name);

  // 1. Home renders and is branded.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const title = await page.title();
  if (!/Lucent/.test(title)) errors.push(`${name} bad title: ${title}`);
  if (!(await page.locator("h1").first().isVisible())) errors.push(`${name} h1 not visible`);

  // 2. Results dashboard renders from the seeded audit.
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [
    "seo-audit-result",
    JSON.stringify(AUDIT),
  ]);
  await page.goto(`${BASE}/results`, { waitUntil: "networkidle" });
  await page.getByText("Overall SEO", { exact: false }).first().waitFor({ timeout: 15000 });
  const body = (await page.locator("body").innerText()).toLowerCase();
  for (const needle of ["technical checks", "page speed", "example.com"]) {
    if (!body.includes(needle)) errors.push(`${name} results missing: ${needle}`);
  }

  // 3. Chat input mounts (no provider call is made).
  await page.goto(`${BASE}/results/ai-summary`, { waitUntil: "networkidle" });
  await page.locator("#chat-input").waitFor({ timeout: 15000 });

  // 4. Layout does not overflow horizontally.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 1) errors.push(`${name} horizontal overflow ${overflow}px`);

  // 5. Mobile nav opens.
  if (device) {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    if (!(await page.getByRole("navigation").last().isVisible())) {
      errors.push(`${name} mobile nav did not open`);
    }
  }

  await browser.close();
  return name;
}

const tested = [];
tested.push(await run("chromium", chromium));
tested.push(await run("firefox", firefox));
tested.push(await run("webkit", webkit));
tested.push(await run("iphone15-webkit", webkit, devices["iPhone 15"]));

console.log(JSON.stringify({ base: BASE, tested, errors }, null, 2));
if (errors.length > 0) process.exitCode = 1;
