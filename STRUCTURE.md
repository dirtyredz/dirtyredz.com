# STRUCTURE — dirtyredz.com

## Overview

Personal portfolio site for David "Dirtyredz" McClain — AI workflow, case studies, projects, mods and biography. **Vite 6 + React 18 + react-router 7**, plain CSS (no
CSS framework, no state library; node:test for `src/lib` and the review tools). Static SPA deployed on **Cloudflare
Pages** (project `dirtyredz-com`, production branch `master`: `npm run build` → publish
`dist/`, Node pinned via `.node-version`; `public/_redirects` provides the `/*` →
`/index.html` SPA fallback so React Router owns client-side routes). Production deploys
are CI-gated: the `deploy` job in `.github/workflows/ci.yml` runs after `check` on pushes to `master`
and publishes `dist/` via `wrangler pages deploy` (Pages' automatic deploys are disabled).

Home, How I work and the three case studies use authored content. Projects combines a fixed selection with the same GitHub feed used by Mods. `src/lib/github.js` fetches public repos, classifies each as
a _mod_ or a _project_ by language/keyword/topic heuristics, and caches to
`localStorage`. `src/hooks/useGithub.js` merges in hand-written entries (private/off-GitHub
work) and falls back to the curated static lists in `src/data/` when the API is
unreachable. Both feeds render the same `Card` component off that one shape, declared as the JSDoc
`@typedef CardItem` at the top of `src/lib/github.js`.

## Layout

```
.                        # config + docs only (package.json, vite.config.js, .node-version, index.html, README, STRUCTURE.md, AGENTS.md, CLAUDE.md, docket.json, eslint.config.js, .prettierrc.json, .prettierignore, .editorconfig)
├── scripts/             # manual maintenance tooling (Node, run via npm scripts)
│   └── generate-fallback.mjs  # npm run gen:fallback — rewrites data/mods.js + projects.js
│   └── review/          # private review tooling
│       ├── mint-tokens.ps1    # owner-run once: mint the two tokens into 1Password
│       ├── setup.ps1          # Access app, KV namespace, Worker deploy
│       ├── publish.ps1/.mjs   # inventory a file or folder and upload it to KV
│       ├── namespace.json     # KV namespace title shared by setup and publish
│       └── publish.test.mjs  setup.test.mjs  test-shell.mjs
├── review-worker/       # Wrangler config for the protected /review routes
├── .github/workflows/   # CI + gated deploy: ci.yml (check: format:check, lint, test, build; deploy)
├── docs/                # the living-doc set (ARCHITECTURE, DECISIONS, FEATURES, ROADMAP, GOTCHAS, BACKLOG (pointer to items/)) + items/ (Docket work items)
├── public/              # served verbatim at / — fonts, img, favicon, manifest, _redirects
└── src/
    ├── main.jsx         # Vite entry: mounts <App> in <BrowserRouter>, imports global.css
    ├── App.jsx          # app shell: Nav + <Routes> + Footer, ScrollToTop on navigation
    ├── pages/           # one default-export component per route, with page-specific CSS as needed
    │   ├── Home.jsx/.css  About.jsx/.css  Mods.jsx/.css
    │   ├── HowIWork.jsx  StandIn.jsx  AgenticHarness.jsx/.css  CommandDeck.jsx/.css
    │   └── Projects.jsx  NotFound.jsx
    ├── components/      # shared UI with component-specific CSS as needed
    │   ├── Nav.jsx/.css   Footer.jsx/.css
    │   ├── Steps.jsx  SelectedProjects.jsx  UpdateStory.jsx
    │   └── Card.jsx/.css  # + CardSkeleton loading state
    ├── hooks/           # React behaviour, no markup
    │   ├── useGithub.js   # fetch → classify → merge manual → fallback
    │   └── useReveal.js   # IntersectionObserver scroll-in animation
    ├── data/            # content: hand-edited selections + generated fallback snapshots
    │   ├── site.js       # identity, tagline, githubUser (single source) + derived github URL
    │   ├── manual.js     # project blurbs, write-ups and case links (wins on title collision)
    │   ├── workflow.js  featuredProjects.js  # shared ordered selections
    │   └── mods.js  projects.js   # GENERATED offline fallback lists — never hand-edit
    ├── lib/             # external-service clients + their domain rules
    │   ├── github.js     # GitHub API fetch, mod/project heuristics, overrides, cache
    │   └── github.test.mjs  # node:test: pagination (co-located; `npm test`)
    ├── review/          # separate Cloudflare Worker; React never imports it
    │   ├── worker.js    # routing, KV reads, pages (+ worker.test.mjs)
    │   ├── access.js    # Access JWT verification + signing-key cache
    │   └── keys.js      # KV keys, MIME, TTL (shared with publish)
    └── styles/
        └── global.css   # design tokens, base layout and shared portfolio styles
```

**Enforced homes:**

- `src/review/` — separate Cloudflare Worker entry in `worker.js`, Access JWT checks in `access.js` and shared KV keys, MIME and retention in `keys.js`. React never imports these modules.
- `scripts/review/` — PowerShell setup and publication, with Node publication importing only the shared review rules. Both review directories keep co-located `node:test` coverage in `npm test`.
- `review-worker/` — isolated Wrangler configuration for the protected routes. See [REVIEW.md](docs/REVIEW.md).
- `src/pages/` — one route component per file, with page-specific CSS beside the JSX when needed
- `src/components/` — shared UI with component-specific CSS beside the JSX when needed
- `src/styles/global.css` — design tokens, base layout and shared portfolio styles, including the numbered steps in `Steps`, the cards in `SelectedProjects` and case-study captions
- `src/hooks/` — reusable React hooks (data fetching, DOM behaviour); no markup
- `src/data/` — content, no logic: hand-edited `site.js`, `manual.js`, `workflow.js` and `featuredProjects.js`, plus `mods.js` / `projects.js`, which are generated by `scripts/generate-fallback.mjs` (never hand-edit)
- `scripts/` — manual maintenance tooling run via `npm run`; imports `src/lib/` rather than duplicating its rules
- `src/lib/` — external-service clients and their domain rules (GitHub API + classification), plus co-located `*.test.mjs` (node:test, run by `npm test`; nothing imports them, so Vite never bundles them)
- `src/styles/` — global CSS: design tokens and base/layout rules
- `docs/` — the living-doc set; the repo root is config and docs only
- `.github/workflows/` — GitHub Actions workflows (`ci.yml`); config only, no code
- Root tooling config: `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`
- `src/main.jsx` — Vite's mandated entry module, referenced by `index.html`
- `src/App.jsx` — router shell; the only place routes are declared

Everything else at the repo root is configuration or documentation. `public/` is served
verbatim and holds assets only, never code.

## Components

| Component                      | Responsibility                                                                                  | Key files                                                                                                                                   | Depends on                                                                 |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Entry / shell                  | Mount React, declare routes, scroll-reset, frame every page                                     | `src/main.jsx`, `src/App.jsx`                                                                                                               | react-router, `components/`, `pages/`, `styles/global.css`                 |
| Pages                          | One per route; compose cards + copy, own their page CSS                                         | `src/pages/*.jsx`                                                                                                                           | `hooks/`, `components/Card.jsx`, `data/site.js`                            |
| Shared UI                      | Nav, Footer, Steps, SelectedProjects, UpdateStory, Card + CardSkeleton                          | `src/components/*.jsx`                                                                                                                      | react-router, `data/site.js`                                               |
| Data access                    | Fetch/classify GitHub repos; merge manual entries; fall back offline                            | `src/lib/github.js`, `src/hooks/useGithub.js`                                                                                               | `data/manual.js`, `data/mods.js`, `data/projects.js`, `localStorage`       |
| Presentation behaviour         | Scroll-into-view reveal animation                                                               | `src/hooks/useReveal.js`                                                                                                                    | IntersectionObserver                                                       |
| Content                        | Identity, workflow, selections, manual entries and generated snapshots                          | `src/data/*.js`                                                                                                                             | —                                                                          |
| Tests                          | node:test run by `npm test`: GitHub pagination, review Worker, publish, setup and token minting | `src/lib/github.test.mjs`, `src/review/worker.test.mjs`, `scripts/review/*.test.mjs`                                                        | the modules under test                                                     |
| Private reviews                | Access-gated Worker over expiring KV items                                                      | `src/review/*.js`, `review-worker/wrangler.jsonc`                                                                                           | `jose`, Cloudflare Access + KV                                             |
| Review tooling                 | Mint tokens, provision, publish                                                                 | `scripts/review/*`                                                                                                                          | `src/review/keys.js`, `wrangler`, `markdown-it`, 1Password CLI (mint only) |
| Fallback regeneration          | Manual: live fetch → site's own classifier → rewrite the two fallback files                     | `scripts/generate-fallback.mjs`                                                                                                             | `src/lib/github.js`, GitHub API                                            |
| Styling                        | Shared portfolio styles in global CSS, page and component overrides beside the JSX              | `src/styles/global.css`, `src/**/*.css`                                                                                                     | —                                                                          |
| Quality gates (lint/format/CI) | ESLint + Prettier checks and CI on push/PR                                                      | `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.github/workflows/ci.yml`; npm scripts `lint`, `format`, `format:check`, `test` | npm scripts, GitHub Actions                                                |
| Build & deploy                 | Dev server (tunnel hosts allowed), production build, SPA redirect                               | `vite.config.js`, `.node-version`, `public/_redirects`, `.github/workflows/ci.yml` (deploy job)                                             | Vite, Cloudflare Pages, `cloudflare/wrangler-action`                       |

## Structural debt

**Last full review: 2026-09-17** — baseline, whole codebase. Three Claude lenses
(componentization, abstraction, topology) plus a Codex `gpt-5.6-sol` cross-model sign-off,
which returned **PASS with no P0**.

At that baseline, 17 JS modules under `src/` plus `src/lib/github.test.mjs` and `scripts/generate-fallback.mjs`; largest is `lib/github.js` at ~264 lines (the `CardItem` typedef, fetch timeout, the `fetchLiveItems()`/`fetchRepos()` split and pagination) — nothing near the 800-line cap. No
directory holds more than 5 code files. Dependency graph verified acyclic, with nothing in
`lib/` or `data/` importing upward: `pages → hooks → {lib, data}`, plus pages → components
and pages → `data/site.js`. `lib/github.js` has one import, `githubUser` from `data/site.js` (dk-f6f1db50,
2026-10-13); `site.js` imports nothing, so the edge points downward and stays Node-safe. No other
`lib → data` edge exists. The Layout block above was
checked against the real tree in both directions and matches.

**The structure is sound.** Every deferred finding is tracked in
Docket items in [`docs/items/`](docs/items/) (`dk list`) — P0 is empty and that is the correct state. In summary:

- **P1 ×3** — the `data/mods.js` / `projects.js` snapshots were undocumented stale-tolerant
  fallbacks (dk-77bae980) — now generated by `npm run gen:fallback` (7a4e059), so they can still go
  stale between runs but never by hand-drift; the card item shape was re-asserted by four producers
  (now documented once as `CardItem`, still no TypeScript or test to catch drift; dk-788efc26); `fetchRepos` has no request timeout, so a _hanging_ GitHub
  request never reaches the fallback the way a _failing_ one does (dk-d343facb) — **fixed in 71065b6** (8 s `FETCH_TIMEOUT_MS`).
- **P2 ×2** — two earned-but-deferred extractions: `CardGrid`
  (dk-ee92652e) and `PageHeader` (dk-a5431344).

**Examined and deliberately left alone** — recorded in the watch list in `docs/DECISIONS.md` with the
trigger that would change each verdict, so a future baseline need not re-litigate them:

- Splitting `lib/github.js` into HTTP client + classifier. The two jobs are ~55 and ~65
  lines and still share the same `REPO_OVERRIDES` / `blob()` helpers, so a split today yields two
  files that always change together. Verdict kept ("not yet") at ~264 lines; revisit if the transport grows (e.g. auth or ETag). The `fetchLiveItems()` extraction (pure transport + timeout + classify + sort, under a thin cached `fetchRepos()` wrapper) is done (dk-9e99a9a0); revisit if the classifier grows materially.
- Renaming `src/lib/` to `src/github/`. The topology lens flagged `lib/` as a generic
  bucket; the Codex sign-off overruled it — the folder has a precise responsibility in the
  Layout above, and a second client is not required to justify a conventional
  external-integration boundary. Revisit when a second client appears.
- Extracting the duplicated `usingFallback` / empty-state block. Two four-line call sites;
  both the abstraction lens and Codex declined to extract at this size. Revisit at a third
  list page.
- Adding a typechecker — a decision, not an oversight (no TypeScript in the repo; rejected in the
  2026-10-15 ADR). See [`docs/DECISIONS.md`](docs/DECISIONS.md).

**Fixed during the baseline itself:** the `sessionStorage` / `localStorage` error in this
file (caught independently by two lenses), `Nav.jsx` bypassing the `data/site.js` seam with
two hardcoded URLs, the README pointing contributors at the fallback files as though they
were primary content, and a stray tracked `.claude-launch-tmp` at the repo root.

**`src/data/` mixed-content verdict (updated).** It held hand-authored content beside two stale-prone snapshots. With the generator landed, `mods.js` / `projects.js` are generated artefacts (committed like a lockfile) and carry a GENERATED header; The authored files include identity, manual entries, workflow and featured projects. All are data the app imports, and the header marks which are which. Revisit if more generated files appear (then a `src/data/generated/` subfolder).
