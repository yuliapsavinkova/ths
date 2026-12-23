# Modern Full-Stack Web Application

A modern, high-performance full-stack web application built with **React 19**, **TypeScript**, **Vite**, **Express**, and a custom **CSS Design Token Architecture**.

---

## 🛠️ Technology Stack

### Frontend
- **Framework & Core:** [React 19](https://react.dev/) with [TypeScript](https://www.typescriptlang.org/)
- **Build Tool & Dev Server:** [Vite](https://vitejs.dev/) with Fast Refresh
- **Styling & Architecture:** Custom CSS Token-Driven Design System
  - Zero CSS-in-JS runtime overhead
  - Standalone, portable CSS design tokens (`/src/styles/tokens/`)
  - Normalized base reset, typography scale, and responsive layout primitives (`/src/styles/base/`)
  - Modern CSS features: OKLCH color spaces, CSS custom properties, and `@media` queries with `postcss-custom-media`
- **Animations:** [Motion](https://motion.dev/) for smooth, declarative UI transitions and layout effects
- **Icons:** [Lucide React](https://lucide.dev/)

### Backend & API
- **Server:** [Express](https://expressjs.com/) embedded with Vite middleware in development
- **Language & Runtime:** TypeScript executed via [tsx](https://github.com/privatenumber/tsx) in dev and compiled to a standalone CommonJS bundle via [esbuild](https://esbuild.github.io/) for production

---

## 📂 Project Architecture

```text
├── api/                  # Generated standalone ESM serverless bundles for Vercel (MUST stay committed)
├── api-src/              # Source wrappers for Vercel API routes (bundled into api/*.js via esbuild)
├── public/               # Static assets, well-known manifests, and self-destructing sw.js
├── server/
│   ├── core/             # Framework-free submission handlers shared by Express and Vercel
│   ├── routes/           # Express route wrappers (with local JSON backup persistence)
│   └── utils/            # Email templates, layout shell, rate limiter, Vercel adapter, stale-asset helper
├── src/
│   ├── components/       # Reusable, modular React components (including BookingPetsStep, BookingContactStep, BookingReceiptCard)
│   ├── data/             # Static configurations & app data
│   ├── styles/
│   │   ├── tokens/       # Pure design tokens (colors, spacing, typography, layout)
│   │   ├── base/         # Global resets, element typography, utilities, animations
│   │   └── *.css         # Component-specific styles
│   ├── utils/            # Shared pricing, calendar, email, and formatting helpers (also imported by server/)
│   ├── App.tsx           # Main application entry component
│   └── main.tsx          # Client-side DOM mounting
├── server.ts             # Express application & Vite development middleware
├── vercel.json           # Vercel build, cache headers, and stale-asset rewrites
├── package.json          # Project manifest & build scripts
├── tsconfig.json         # TypeScript configuration
└── vite.config.ts        # Vite configuration
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18.0.0 or higher recommended)
- **pnpm** (v8.0.0 or higher)

### 1. Clone & Install Dependencies

```bash
git clone <repository-url>
cd <repository-directory>
pnpm install
```

### 2. Start Development Server

```bash
pnpm dev
```

The application will start with live reload at **`http://localhost:3000`**.

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Boots the Express server and Vite development middleware via `tsx` on port `3000`. |
| `pnpm build` | Builds client assets (`dist/`), bundles `server.ts` into `dist/server.cjs`, and bundles `api-src/*.ts` into self-contained `api/*.js` files using `esbuild`. |
| `pnpm start` | Runs the production server (`node server.ts`). |
| `pnpm lint` | Runs TypeScript static type checking without emitting files (`tsc --noEmit`). |
| `pnpm preview` | Locally preview the client-side production build with Vite. |
| `pnpm clean` | Cleans up the `dist` build directory and compiled server artifact. |

---

## 🏗️ Production Build & Deployment

To generate the frontend bundle, Express bundle, and Vercel serverless bundles:

```bash
pnpm build
```

> **Package manager:** This project uses **`pnpm`** (`pnpm-lock.yaml`). Avoid mixing `npm` and `pnpm` or committing `package-lock.json`, as that can cause missing native Rollup binaries on Apple Silicon and lockfile mismatches on Vercel.

### Why `api/*.js` Is Committed (and When to Rebuild)

This project shares one copy of its pricing, validation, formatting, and email code across:

- **Frontend (`src/`)**
- **Express (`server/`)**
- **Vercel serverless functions (`api-src/` → `api/*.js`)**

Because `package.json` uses `"type": "module"` and TypeScript uses bundler-style `.ts` import extensions, Vercel's standalone per-file builder cannot resolve cross-folder `.ts` imports directly. To avoid duplicating backend logic, `pnpm build` runs `esbuild` to bundle each file in `api-src/*.ts` into a self-contained ESM file inside `api/*.js` (with `resend` as the only external import).

Vercel discovers serverless routes from the `/api/` folder **in the Git repository** before running `buildCommand`. That means `api/*.js` must stay tracked in Git (do not add `api/*.js` to `.gitignore`).

| What you changed | Do you need to run `pnpm build` before pushing? |
|---|---|
| Frontend only (`src/`, styles, images, copy) | **No** — Vercel rebuilds `dist/` automatically on push. |
| Backend or shared logic (`server/`, `api-src/`, or `src/utils/*` imported by the backend) | **Yes** — run `pnpm build` and commit the updated `api/*.js` files so Vercel deploys matching API code instead of stale bundles or `404`s. |

> **Important:** Shared helpers imported by `api-src/*.ts` (such as `server/utils/vercelAdapter.ts`) must live **outside** `api-src/*.ts` because the `esbuild api-src/*.ts` glob turns every top-level file in `api-src/` into a serverless endpoint in `api/`.

### Environment Variables

Set these in Vercel (and locally when testing email delivery; never commit secrets):

- `RESEND_API_KEY`
- `SITTER_EMAIL_FROM`
- `SITTER_EMAIL_TO`

---

## 🧹 Service Worker Cleanup & Stale-Asset Protection

- **`public/sw.js` (keep deployed long-term):** A self-destructing service worker served with `Cache-Control: no-cache, no-store, must-revalidate, max-age=0` (configured in both `vercel.json` and `server.ts`). Returning visitors who still have the legacy May 2026 service worker cached will fetch this file, clear old caches, unregister the worker, and reload cleanly. Keep it in place for months so infrequent visitors get cleaned up too.
  - After deploying changes to `/sw.js` behind Cloudflare, purge `https://yulia.sitterjourney.com/sw.js` under **Caching → Configuration → Custom Purge** so Cloudflare does not keep serving an older cached response or `404`.
- **`/api/stale-asset` (separate safety net):** Rewrites missing `/assets/*.js` and `*.mjs` requests to a tiny no-cache script that performs a single safe reload (`?_v=...`). Keep this even after the old service worker is gone—it protects open browser tabs and proxy-cached HTML after new deployments.

