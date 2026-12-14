# AGENTS.md

## Purpose
Lucent — AI-powered SEO audit tool that scores a website's technical SEO health and explains the results in plain language. Capstone project, FlyRank AI internship. Live at https://lucent-audit.vercel.app.

## Assistant
- OpenCode (terminal-based AI coding agent), configured in `opencode.jsonc`

## Stack
- Node.js (LTS), Git
- Next.js / React + Tailwind CSS, Recharts
- Google PageSpeed Insights API, Cheerio (HTML scraping), Gemini API (free tier) via Vercel AI SDK
- No persistence in MVP (audits are ephemeral); Supabase deferred to Planned

## Commands
- npm run dev              # start dev server
- npm run build            # production build
- npm run lint             # lint
- npm test                 # unit/component tests
- npm run test:e2e         # Playwright end-to-end (mocks /api/audit)
- npm run verify:browsers  # cross-browser smoke pass against production

## Agents
- frontend (React/Next.js, Tailwind, Recharts) — .opencode/agents/frontend.md
- backend (API routes, scraping, AI layer) — .opencode/agents/backend.md

## Conventions
- Commits follow Conventional Commits
- No secrets committed; API keys live in .env.local
- Keep README and SPEC.md accurate and up to date with repo purpose
- Keep subagents' model, permissions, and responsibilities accurate
