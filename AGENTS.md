# drmaas.me

Astro v6 · Tailwind v4 · daisyUI 5 · TypeScript · pnpm

## Commands

| Command | Action |
|---------|--------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Build to `dist/` |
| `pnpm preview` | Preview production build |
| `pnpm check` | Astro check + lint |
| `pnpm lint` | Biome lint `./src` and `./worker` |
| `pnpm format` | Biome format `./src` |
| `pnpm typecheck` | Site `tsc --noEmit`, `typecheck:worker` (`worker/tsconfig.json`), and `typecheck:api` (`pnpm --filter @drmaas/resume-api exec tsc --noEmit`) |
| `pnpm test` | Vitest |
| `pnpm deploy` | Deploy API worker + main site to Cloudflare |
| `pnpm deploy:api` | Deploy only the API worker |
| `pnpm deploy:site` | Build + deploy only the main site |
| `pnpm resume:pdf` | Regenerate `public/docs/Daniel_Maas_Resume.pdf` from `src/lib/profile.ts` |

## Architecture

Two Cloudflare Workers in a single repo:

- **Main site** (`drmaas.me`): Astro static site deployed via Workers Static Assets. `wrangler.jsonc` at root builds `./dist` into the `ASSETS` binding with `run_worker_first: true` so `worker/site.ts` runs before static files; it 301-redirects `www.drmaas.me` and HTTP to `https://drmaas.me` and sets HSTS on apex/www responses. No adapter — pure SSG output served by Cloudflare Workers.
- **Resume API** (`api.drmaas.me`): Counter service using a Durable Object for strongly-consistent visitor counting. Lives under `api/` with its own `wrangler.jsonc` and `package.json`.

## Conventions

- **Path aliases**: `@components/*` → `src/components/*`, `@layouts/*` → `src/layouts/*`
- **Tailwind**: v4 via `@tailwindcss/vite` plugin. Config in `tailwind.config.ts` (v3 compat for daisyUI/typography)
- **daisyUI**: data-theme on `<html>`. Night theme for dark mode
- **Content**: MDX in `src/posts/`, content collections via `src/content.config.ts`
- **Markdown**: rehype-slug, rehype-autolink-headings, remark-smartypants, expressive-code (one-dark-pro theme, line numbers)
- **Search**: fuse.js (client-side)
- **CMS**: [Sveltia CMS](https://github.com/sveltia/sveltia-cms) at `/admin` for content authoring. Config in `public/admin/config.yml`. Auth via GitHub OAuth through a Cloudflare Worker at `sveltia-cms-auth.drmaas.workers.dev` ([Sveltia CMS Auth](https://github.com/sveltia/sveltia-cms-auth)).
- **Linting**: Biome (no ESLint), commitlint with conventional commits, husky + lint-staged
- **Styling**: scopedStyleStrategy `"where"` in astro config
- **Site URL**: `https://drmaas.me`, trailing slash always
- **Resume page**: `/resume/` — ported from `cloud-resume-ui`, now an Astro page in `src/pages/resume/index.astro`
- **Resume PDF**: static file at `public/docs/Daniel_Maas_Resume.pdf`, linked from the resume page. Content comes from `src/lib/profile.ts` (`resume*` + `resumePdf*`). Regenerate with `pnpm resume:pdf` (Chromium required; fallback: `node --experimental-strip-types ./scripts/generate-resume-pdf.ts`). Agent workflow: `.agents/skills/regenerate-resume-pdf/SKILL.md`
- **Visitor counter**: `api/src/counter.do.ts` — Durable Object with atomic counter. Deployed as separate Worker at `api.drmaas.me`
- **Resume API URL (site)**: `PUBLIC_RESUME_API_URL` in `.env` (see `.env.example`; default `https://api.drmaas.me`). Used by `src/lib/resume-api.ts` for the resume page counter. Point at `http://127.0.0.1:8787` when running `wrangler dev` in `api/` alongside `pnpm dev`
- **Resume API CORS**: `api/src/cors.ts` — only `https://drmaas.me` and `http://localhost` / `http://127.0.0.1` (any port) for local dev; disallowed browser origins get no CORS headers (403 on preflight)
- **Resume API rate limit**: `api/src/rateLimiter.do.ts` — per `CF-Connecting-IP`, 10 `POST /resume/increment` requests per 60s window; returns **429** with `Retry-After` when exceeded
- **CI**: `.github/workflows/ci.yml` on pull requests — `pnpm install`, `pnpm check`, `pnpm typecheck`, `pnpm test:ci` (`pnpm build` then `vitest run` so dist-backed suites run), then `pnpm test:e2e` with `CI=true` (focus-visible keyboard UX; `e2e/focus-visible.e2e.ts`, `playwright.config.ts` serves `pnpm preview`). The `verify` job uses the `mcr.microsoft.com/playwright:v1.56.1-noble` container image on `ubuntu-24.04` so Chromium matches `@playwright/test` without a separate browser install step (`ubuntu-latest` + `playwright install --with-deps` is unsupported with Playwright 1.56.1). No deploy. `pnpm test:ci` runs Vitest once after build, including `api/src/cors.test.ts` and other suites under the repo Vitest config.
- **Deployment**: GitHub Actions (`.github/workflows/deploy.yml`) on `main` and `workflow_dispatch` — one root `pnpm install --frozen-lockfile` (workspace includes `api/`), same verify steps as CI including `pnpm test:e2e` with `CI=true` in the `mcr.microsoft.com/playwright:v1.56.1-noble` container on `ubuntu-24.04`, then deploy API worker with `pnpm --filter @drmaas/resume-api exec wrangler deploy` and main site with `pnpm exec wrangler deploy` (root-pinned Wrangler ^4)
- **CI secrets**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`