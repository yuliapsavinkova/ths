# Project Styling & Execution Instructions

## CSS & Styling Rules (Strictly Enforced)

1. **NO Inline CSS**: Do not use `style={{ ... }}` in JSX or HTML elements under any circumstances.
2. **NO Tailwind CSS**: Do not use Tailwind utility classes (e.g. `flex`, `bg-blue-500`, `p-4`, `text-center`, etc.).
3. **Use Custom CSS Design System**: Always use the class-based CSS design system located in `/src/styles/` powered by design tokens in `/src/styles/tokens/`.
4. **NO `!important`**: Never use `!important` in CSS declarations.
5. **Class Names & CSS Tokens**: All styles must use CSS classes defined in modular `.css` files under `/src/styles/` and reference variables like `var(--color-...)`, `var(--space-...)`, `var(--radius-...)`, `var(--font-...)`, etc.

## Code Formatting

Match the formatting of existing files and follow `.prettierrc` and `.editorconfig` as the source of truth.

## Package Manager & Build Rules

1. **Use `pnpm` only**: This repo uses `pnpm-lock.yaml` and `vercel.json` runs `pnpm build`. Do not commit `package-lock.json` or mix `npm` and `pnpm`.
2. **Keep `api/*.js` committed**: Never add `api/*.js` to `.gitignore`. Vercel reads `/api/` from Git before running `buildCommand`.
3. **Rebuild after backend changes**: Run `pnpm build` (or `npm run build` in environments without `pnpm`) whenever modifying `server/`, `api-src/`, or `src/utils/` files imported by the server, so `api/*.js` stays in sync.
4. **Shared `api-src/` helpers live outside `api-src/`**: Put shared Vercel helpers (like `server/utils/vercelAdapter.ts`) outside `api-src/`, because `esbuild api-src/*.ts` turns every top-level file into a serverless endpoint under `/api/`.
5. **Framework-free core**: Keep `server/core/handlers.ts` free of Express, `@vercel/node`, `dotenv`, and `fs` so it bundles cleanly for both Express and Vercel.

## Caching & Recovery Rules

1. **Keep `public/sw.js`**: It is a self-destructing service worker that clears legacy caches and unregisters old workers. Preserve its `Cache-Control: no-cache, no-store, must-revalidate, max-age=0`, `Pragma: no-cache`, and `Expires: 0` headers in both `vercel.json` and `server.ts`.
2. **Keep `/api/stale-asset`**: Keep the missing JS/MJS chunk rewrite in `vercel.json` and Express fallback in `server.ts`.

## Privacy, Testing & Docs Rules

1. **No personal data in repo**: Never put personal emails, full names, or phone numbers in code, tests, docs, or JSON backup files.
2. **Safe email testing**: Always use `delivered@resend.dev` (never a personal email) for live email tests, and reset `bookings.json`, `feedback.json`, and `subscribers.json` to `[]` after testing.
3. **No hardcoded contact email**: Preserve `CONTACT_EMAIL_PARTS` in `src/data/site.ts` and reuse `getContactEmailAddress()`.
4. **`README.md` stays technical & human-readable**: Keep `README.md` focused strictly on engineering/setup details—no business/domain references and no AI-rule text.
5. **Keep commented-out features**: Do not delete the commented-out Newsletter or Specialized Care sections; they are intentionally hidden for now.

## Image Format, Naming & Optimization Rules

1. **Location & clean filenames**: Store all site images in `/public/images/` using lowercase `kebab-case` filenames with **no timestamps** (e.g. `destinations-beach-home.webp`, not `destinations_beach_home_1798179757984.jpg`). Never leave raw generated `.jpg`/`.png` files in `/src/assets/images/`.
2. **WebP format, 3:2 aspect ratio & two responsive sizes**: Optimize every new image as stripped WebP in a **`3:2` aspect ratio** (`aspect-ratio: 3 / 2` in CSS) unless asked otherwise, in two sizes matching `getResponsiveSrcSet()` in `src/utils/imageUtils.ts`:
   - Regular: `<name>.webp` — `900×600` (quality ~76–82)
   - Small: `<name>-sm.webp` — `600×400` (quality ~76–80)
   - If a specific image intentionally uses different dimensions, add it to `CUSTOM_WIDTH_MAP` in `src/utils/imageUtils.ts`.
3. **Register & render responsively**: Add new image paths under `SITTER_IMAGES` in `src/data/site.ts` and render with `srcSet={getResponsiveSrcSet(...)}`, appropriate `sizes`, matching intrinsic `width`/`height`, `loading="lazy"` (for below-the-fold images), `decoding="async"`, descriptive `alt`, and `referrerPolicy="no-referrer"`.
