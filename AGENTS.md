# AGENTS.md — Mentenaz Forge Landing Page

Marketing site + auth gateway for Mentenaz Forge. Next.js 16 / React 19 / TypeScript, deployed on **Vercel**. The site covers two apps: **Forge Super** (the Zed/GPUI app, built and released from `mentenaz/mentenaz.Forge.Super`) and the previous Tauri Forge at `/legacy` (its private source `mentenaz/forge` is built by `legacy-release.yml` in this repo).

**Branch note:** `main` is the deploy branch and holds the site. `master` is stale (last commit July 2026) — don't build on it.

## Commands

```bash
npm run dev          # Next.js dev server
npm run build        # tsc → Next.js build (Vercel uses this)
npm run start        # Production server (local preview)
npx tsc --noEmit     # TS type-check
npm run lint         # ESLint (eslint-config-next)
```

`npm run build` first runs `scripts/check-docs.mjs` (also `npm run check:docs`), which fails the build for a docs page without a file, a file not listed in `src/lib/docs.ts`, an unknown tutorial feature, or an internal link that goes nowhere. It also counts the screenshots still marked to do.

No test framework. SCSS via `sass` v1.101. **Tabs** for indentation. React 19 compiler enabled (`reactCompiler: true` in `next.config.ts`).

## Environment Variables

```
# Forge Supabase (project: daquiwsaqffoxtqijwzo)
NEXT_PUBLIC_SUPABASE_URL=https://daquiwsaqffoxtqijwzo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...

# AI Twin Supabase (project: fqcmblxweslqhspgnluw)
NEXT_PUBLIC_TWIN_URL=https://fqcmblxweslqhspgnluw.supabase.co
NEXT_PUBLIC_TWIN_ANON_KEY=sb_publishable_QQa-b2S...

# GitHub webhook (server-side only; set in Vercel, never commit)
GITHUB_WEBHOOK_SECRET=<set in Vercel>
```

Local: `.env.local` (gitignored). Vercel: set in dashboard → Settings → Environment Variables.

`GITHUB_WEBHOOK_SECRET` was committed in plain text here in public history. Rotate it
and update Vercel; do not paste the new value into this file.

## Two Supabase Projects

**Never mix them up.** Two separate Supabase projects, two separate clients:

| Client | Import | Project |
|---|---|---|
| Forge | `import { supabase } from "@/lib/supabase"` | `daquiwsaqffoxtqijwzo` |
| AI Twin | `import { twin } from "@/lib/twin"` | `fqcmblxweslqhspgnluw` |

Auth helpers: `import { ... } from "@/lib/twin-auth"` (uses AI Twin project).

### Forge project tables
`extensions`, `extension_submissions`, `extension_installs`, `releases`, `release_assets`, `download_events`, `contact_submissions`, `page_views`, `site_stats`, `doc_media`

### AI Twin project tables
`identity`, `topic`, `messages`, `session_messages`, `profiles`

## Docs and their media

The text of a docs page is Markdown in `src/content/docs/<slug>.md`, listed in `src/lib/docs.ts`. A page's steps are its `## N. Title` sections. Screenshots and clips are not in the repo: they are files in the `doc-media` storage bucket with a row in the `doc_media` table (Forge project), shown after the step they belong to. Add one without a deploy:

```bash
node scripts/upload-doc-media.mjs first-flow 2 ./log-inspector.png --alt "The Log node selected" --caption "Set level and message"
```

Needs `SUPABASE_SERVICE_KEY` (in `.env.local`). The page picks it up within about five minutes (`revalidate = 300` in `src/app/docs/[slug]/page.tsx`). A step with no row shows no media; the page text never depends on the lookup. `[//]: # (TODO screenshot …)` lines in a page are unrendered notes of media still to capture.

## Pages (`src/app/`)

| Route | Type | Description |
|---|---|---|
| `/` | Server | Landing page — hero, features, stats, downloads, roadmap, footer |
| `/forge-ai` | Server | AI Twin feature page |
| `/ai` | Server | AI overview with 3 modes |
| `/ai/chat` | Client | **Main chat interface** — guest (5 free via HuggingFace) + authenticated (full AI Twin) |
| `/ai/docs` | Server | AI documentation |
| `/login` | Client | Email/password login via AI Twin Supabase |
| `/signup` | Client | Registration → interview → topics flow |
| `/signup/interview` | Client | 5-chapter AI interview, streaming responses |
| `/signup/topics` | Client | Topic selection grid, upserts to `topic` table |
| `/dashboard` | Client | Authenticated landing |
| `/extensions` | Server | Extension marketplace |
| `/extensions/[id]` | Server | Extension detail by path |
| `/extensions/detail` | Server | Extension detail by `?id=` query param |
| `/extensions/submit` | Server | Extension submission form |
| `/admin` | Client | Admin panel (auth-gated via AI Twin session) |
| `/profile` | Client | User profile page |
| `/newsletter` | Client | Newsletter page |
| `/docs` | Server | Docs hub |
| `/docs/[slug]` | Server | A docs page, Markdown from `src/content/docs` |
| `/docs/releases` | Server | Release notes, newest first (GitHub API, revalidate 600) |
| `/docs/tutorials` | Server | Tutorials hub, grouped by feature |
| `/docs/tutorials/[feature]` | Server | Tutorials for one feature |
| `/legacy` | Server | The previous Tauri Forge, its features and downloads |
| `/story` | Server | How Forge became Forge Super |
| `/app/shortcuts` | Client | Keyboard shortcuts reference |
| `/app/welcome` | Client | Welcome / onboarding |
| `/app/whats-new` | Client | Changelog |

API routes live under `src/app/api`: `releases/sync`, `releases/counts`,
`github-webhook`, `registry/*`, `newsletter`, `newsletter/unsubscribe` and `admin/*`.

Note: `/app/` has a shared `layout.tsx` wrapping all sub-routes.

## Auth Flow

```
Guest (no auth) → 5 free messages via HuggingFace (guest-chat Edge Function)
Signup → /signup → email+password → /signup/interview (5 chapters) → /signup/topics → /dashboard
Authenticated → Full AI Twin access (chat/code-assist/brainstorm)
```

Session managed by `twin-auth.ts`: caches tokens in localStorage, auto-refreshes. `useSearchParams` must be wrapped in `<Suspense>` (Next.js requirement).

## Edge Functions (`supabase/functions/`)

Deployed to **Forge** project (`daquiwsaqffoxtqijwzo`):
- `guest-chat` — Forge knowledge base in system prompt, HuggingFace fallback, topic-aware responses
- `ai-chat` — Proxies to AI Twin project, forwards user Bearer token
- `github-webhook` — Processes GitHub release events → `releases` + `release_assets` (product `forge-legacy`). The live endpoint is the Next route `src/app/api/github-webhook/route.ts`; the function here is the same logic.
- `newsletter-email` — Newsletter email sending (not in `config.toml` — may need manual deploy)

Deployed to **AI Twin** project (in `../forge/supabase/functions/`):
- `chat`, `code-assist`, `brainstorm` — AI modes with direct-answer rules
- `interview` — 5-chapter onboarding
- `generate-identity`, `update-topic-weight`, `send-forge-registration-confirmation`

### Deploy commands

```bash
cd ../forge  # The Tauri monorepo root (where supabase CLI is linked)
npx supabase functions deploy guest-chat --project-ref daquiwsaqffoxtqijwzo --no-verify-jwt
npx supabase functions deploy ai-chat --project-ref daquiwsaqffoxtqijwzo --no-verify-jwt
npx supabase functions deploy github-webhook --project-ref daquiwsaqffoxtqijwzo --no-verify-jwt
```

Edge Function secrets: `npx supabase secrets set KEY=val --project-ref ID`

## AI Chat (`/ai/chat`)

The most complex page. Key behaviors:
- **Guest mode**: `guest-chat` Edge Function → HuggingFace free inference → topic-aware Forge knowledge fallback
- **Auth mode**: Forwards Bearer token to AI Twin project Edge Functions
- **Streaming**: SSE via `fetch` + `ReadableStream`. Parses `data:` lines
- **SSE buffering**: `sseBufferRef` accumulates partial lines, `{stream: true}` on `TextDecoder`
- **Debounce**: `streamingRef` + 500ms guard prevents React state-batching double-sends
- **Guest limit**: `GUEST_LIMIT = 5` tracked in component state

## Deployment

**Vercel** — auto-deploys on push to `main`.

- Build: `npm run build` (default)
- Output: `.next` (default — NOT `out/`)
- The `out/` directory and `.htaccess` at repo root are artifacts from an earlier cPanel deployment attempt. The `.htaccess` is still tracked in git but unused in production.
- `tsconfig.json` excludes `supabase/` — Edge Functions use Deno, not Node

## Release pipeline

Forge Super ships from `mentenaz/mentenaz.Forge.Super`; the Tauri app's
`legacy-release.yml` here only feeds `/legacy`. A `dev-v*` tag starts three workflows in the
app repo: `build_installers` (Windows/Linux and the GitHub Release), `build_macos` (aarch64
`.dmg`) and `build_macos_intel` (x86_64 `.dmg`). Each then `POST`s the release to
`/api/releases/sync`; `release_download_counts.yml` posts daily to `/api/releases/counts`.

A `dev-vN` tag is an **edge** build. `promote_release.yml` copies a tested one to a normal
release tagged `v<major>.<minor>.<patch>.<N>`, which is the **stable** release, marked latest.
The app reads `/releases/latest`, so installed copies only follow stable. Edge builds are
published as pre-releases once a stable release exists, and as normal releases before that,
so the first build with the dual-tag parser can still reach installed copies.

- Keep the Mac builds separate from `build_installers`: Apple runners are scarce, a Mac
  build takes 1.5–5 hours, and a Mac failure must not touch the release.
- `build_installers` concurrency is per tag, so a second tag cannot cancel the first
  release mid-build. Re-pushing the same tag still replaces that tag's earlier run.
- `build_installers` rejects a malformed tag before any runner starts. `/api/releases/sync`,
  `/api/releases/counts` and `src/lib/release-version.ts` accept both tag shapes,
  `dev-v<digits>` and `v<digits>.<digits>.<digits>.<digits>`.
- `releases.channel` (`stable` / `edge`) comes from migration
  `20261206090000_releases_channel.sql`. Apply it **before** deploying the channel-aware sync
  route, or the insert fails. Only stable rows take `is_latest`; a unique index per product
  enforces it. The newsletter is announced for a new stable release only.
- The homepage lists the Intel `.dmg` as "macOS (Intel)"; it is not hidden.
- Known but deferred: `/api/releases/sync` clears `is_latest` and replaces a release's
  assets before writing, so a failed write can blank the homepage's downloads, and two Mac
  syncs can interleave. Narrow, no known failures. If it ever happens, merge assets by
  `(release_id, filename)` with a unique index; do not merge the Mac workflows.

## Gotchas

| Area | Rule |
|---|---|
| Two Supabase projects | `supabase.ts` = Forge, `twin.ts` = AI Twin — never mix |
| Auth is on AI Twin | `twin-auth.ts` manages sessions against `fqcmblxweslqhspgnluw` |
| `useSearchParams` | Must be wrapped in `<Suspense>` or build warns/errors |
| Extensions detail | `/extensions/[id]` by path; `/extensions/detail?id=` is the older query form |
| Guest chat | Forge project Edge Function → HuggingFace fallback → Forge knowledge |
| Auth chat | Forwards Bearer token to AI Twin project Edge Functions |
| SSE buffering | `sseBufferRef` + `{stream: true}` TextDecoder — don't remove |
| Double-send | `streamingRef` + 500ms debounce — React state batching race condition |
| Markdown | `react-markdown` + `remark-gfm` on assistant messages only |
| `supabase/` excluded from TS | `tsconfig.json` excludes `supabase/` — Edge Functions use Deno |
| Empty `src/app/auth/` | Dead directory, no route. Delete if encountered |
| `supabase/.temp/` tracked | CLI temp files are in git — add to `.gitignore` if cleaning up |
| Edge Function drift | Deployed functions can silently diverge from local — diff before debugging |

## Reference docs

- `../forge/AGENTS.md` — the previous Tauri desktop app (`/legacy` only)
- `E:\zed_Source\AGENTS.md` — Forge Super, the Zed/GPUI app this site ships
- `DESIGN_SYSTEM.md` — Visual tokens and component patterns
- `FEATURES.md` — Feature inventory
