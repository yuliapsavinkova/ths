# Full-Stack React + Vercel Web App

Full-stack TypeScript application built with React 19, Vite 6, Express, and a custom token-based CSS design system. Runs a single shared backend core across both Express (local development) and Vercel serverless functions (production), with transactional email delivery via Resend.

## Highlights

- **Shared dual-runtime backend:** Form validation, pricing logic, rate limiting, HTML escaping, and email templates live in a framework-free core (`server/core/`, `server/utils/`, `src/utils/`) shared by both Express and Vercel without duplicated code.
- **Self-contained serverless bundles:** `esbuild` compiles thin Vercel wrappers (`api-src/*.ts`) into standalone ESM endpoints (`api/*.js`) during `pnpm build`, leaving only `resend` and `node:crypto` external.
- **Custom CSS design system:** Modular stylesheets under `src/styles/` built on CSS custom properties and design tokens (`src/styles/tokens/`) — no Tailwind, no CSS-in-JS runtime, no inline `style` props, and no `!important`.
- **Hardened API handlers:** Server-side input validation and explicit field allowlisting, server-computed pricing and derived fields, honeypot filtering, bounded in-memory IP rate limiting, `node:crypto` reference IDs, sanitized email headers, escaped HTML email templates, malformed-JSON `400` handling, and atomic queued writes for local JSON fallback files.
- **Zero-downtime asset caching:** Immutable long-term caching for hashed `/assets/*` bundles, `must-revalidate` for HTML, a no-cache self-unregistering `public/sw.js` to retire legacy service workers, and a `/api/stale-asset` fallback that recovers open tabs from missing chunk hashes after deploys.

## Prerequisites

- Node.js 20+
- `pnpm` (this repo uses `pnpm-lock.yaml`; stick to `pnpm` and don't commit `package-lock.json` so lockfiles and native optional dependencies like Rollup stay consistent across platforms)

## Local Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy the example env file:

   ```bash
   cp .env.example .env
   ```

   Configure what you need:
   - `RESEND_API_KEY` — API key for Resend transactional email
   - `SITTER_EMAIL_FROM` — verified sender address in Resend
   - `SITTER_EMAIL_TO` — destination address for notification emails
   - `PORT` — optional, defaults to `3000`
   - `GEMINI_API_KEY` — optional

   When email env vars are unset in non-production mode, submissions still work locally and persist to JSON backup files (`bookings.json`, `feedback.json`, `subscribers.json`) via an atomic, per-file write queue. Keep those files reset to `[]` before committing.

3. Start the dev server:

   ```bash
   pnpm dev
   ```

   The app runs on `http://localhost:3000` (Express serving API routes with Vite middleware attached).

## Scripts

| Command        | What it does                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm dev`     | Starts Express with Vite middleware via `tsx` on port `3000`                                           |
| `pnpm lint`    | Type-checks the repo with `tsc --noEmit`                                                               |
| `pnpm build`   | Builds `dist/`, bundles `server.ts` into `dist/server.cjs`, and bundles `api-src/*.ts` into `api/*.js` |
| `pnpm start`   | Starts the server with `node server.ts`                                                                |
| `pnpm preview` | Previews the built frontend with Vite                                                                  |
| `pnpm clean`   | Deletes `dist` and `server.js`                                                                         |

## Project Layout

```text
api/           Generated standalone Vercel ESM bundles (must stay committed)
api-src/       Thin Vercel wrappers bundled into api/*.js by esbuild
public/        Static assets, .well-known manifests, and self-unregistering sw.js
server/
  core/        Framework-free submission handlers shared by Express and Vercel
  routes/      Express route wrappers with local JSON fallback in dev
  utils/       Email templates/layout, rate limiter, escaping, atomic JSON store, Vercel adapter
src/
  components/  Modular React components (multi-step form split into focused subcomponents)
  data/        Static configuration and structured content
  styles/      Token-driven CSS architecture (tokens/, base/, component styles)
  utils/       Shared calculation, date, validation, and formatting utilities
server.ts      Express entry point, static serving, cache headers, and error middleware
vercel.json    Build command, cache headers, and rewrites
```

## Build & Vercel Deployment

Vercel runs `pnpm build` on every push to rebuild `dist/`.

### Why `api/*.js` is committed

`src/`, `server/`, and `api-src/` share the same TypeScript modules. Because `package.json` uses `"type": "module"` and `tsconfig.json` uses bundler-style `.ts` import extensions, Vercel's standalone per-file builder can't resolve cross-folder `.ts` imports directly.

Running `pnpm build` bundles each `api-src/*.ts` entry point with `esbuild` into a self-contained ESM file inside `api/*.js`. Vercel reads `/api/` from the Git repo before running `buildCommand`, so the generated `api/*.js` files stay tracked in Git rather than ignored.

- **Frontend-only changes (`src/` styles/components/assets):** push directly; Vercel rebuilds `dist/`.
- **Backend or shared utility changes (`server/`, `api-src/`, or `src/utils/` used by the server):** run `pnpm build` first and commit the updated `api/*.js` files.

Keep shared helpers imported by `api-src/*.ts` outside `api-src/` (e.g., `server/utils/vercelAdapter.ts`), since the `esbuild api-src/*.ts` glob turns every top-level file in `api-src/` into an endpoint under `/api/`.

### Deployment Environment Variables

Set these in the hosting dashboard (never commit secrets):

- `RESEND_API_KEY`
- `SITTER_EMAIL_FROM`
- `SITTER_EMAIL_TO`

## Caching & Recovery Strategy

- **`public/sw.js`:** Minimal service worker served with `Cache-Control: no-cache, no-store, must-revalidate, max-age=0` (configured in both `vercel.json` and `server.ts`). Clears caches, unregisters any legacy worker, and reloads open clients. If deployed behind a CDN like Cloudflare, purge `/sw.js` once after deploying so edge caches don't keep an older response or `404`.
- **`/api/stale-asset`:** Rewrites requests for missing hashed `/assets/*.js` and `*.mjs` files to a small no-cache script that triggers a single cache-busted reload (`?_v=...`) to protect open tabs after a deployment.

## Code & Styling Conventions

See `AGENTS.md` for project rules: token-based CSS under `src/styles/`, no Tailwind utilities, no inline `style` props, no `!important`, single quotes, trailing commas, semicolons, and 2-space indentation.
