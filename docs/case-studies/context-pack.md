# Context pack — paste into the Claude Project

Keep this file next to the case-study folder and paste its contents into the
Claude Project's knowledge. It exists so the next write-up is a conversation,
not a rebuild.

---

## Who I am

Front-end AI engineering intern (FlyRank AI capstone completed). I build
small, complete products with AI as the primary implementer and myself as the
person who sets scope, reviews, and ships. I care about reproducible results
over demos that only work once.

## Voice

- Plain language. If a sentence needs SEO or infrastructure jargon to work,
  rewrite the sentence instead of teaching the jargon.
- Short declarative sentences. No "leverage", "seamless", "robust",
  "cutting-edge", "delve".
- Say what is true, including the parts that are inconvenient. A limitation
  named in one line is worth more than a feature list.
- Numbers over adjectives: "5.7:1 contrast", "290-second budget", "46 tests".
- First person, past tense for things that shipped.

## Stack I work in

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind CSS v4 with CSS variables, Recharts for charts
- Vercel AI SDK (`streamText`, `toUIMessageStream`) + Gemini 2.5 Flash
- Cheerio for static HTML, Google PageSpeed Insights API for performance
- No database in the MVP; `sessionStorage` carries state between routes
- Deployed on Vercel (Fluid compute, 300s ceiling)

## Identity kit

- Warm paper `#faf8f5`, ink `#181614`, terracotta `#b83b1d` (brand + action)
- Status: success `#166534`, warning `#a16207`, danger `#b91c1c`
- Type: Geist; hero `text-4xl sm:text-5xl font-semibold tracking-tight`
- Rules: 44px minimum touch targets, visible focus rings, no generic
  SaaS blue/purple, no decoration that does not carry meaning.

## How I write a case study

Three beats, one short paragraph each:

1. **Problem** — what was broken, for whom, what it cost them.
2. **What I did** — the two or three decisions that mattered, plus one thing
   that went wrong and what caught it.
3. **What came of it** — a number or a link.

If beat 3 has no number and no link, the case is not finished.

Case files live in `docs/case-studies/<slug>.md` and are linked from the root
README. The steps are in `docs/case-studies/README.md`.

## What to never write

- "AI-powered" as a feature. Say what the AI does and what it is not allowed
  to do (here: it explains, it never scores).
- Claims I cannot point to a commit, a test, or a URL for.
- Screenshots of a local build when a deployed URL exists.
