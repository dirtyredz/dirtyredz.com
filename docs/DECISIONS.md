# DECISIONS — dirtyredz.com

Architecture decisions and their rationale, newest first. Each entry records what was
chosen, why, and what was rejected — the rejected alternatives are the point, since a
decision without them is just a description.

Reconstructed from git history and code during the 2026-09-17 baseline review. Dates are
commit dates. Entries before 2026-08 are inferred from the historical tree and marked as such.

---

## 2026-12-29 — Keep authored selections alongside the GitHub feed

The opening pages explain decisions in a fixed order, independent of API availability and push dates. Projects retains the live archive below that selection. Mods keeps its game groups. Manual entries still win title collisions, including entries that now have public repositories.

Private cases use approved prose and diagrams. Keep source material outside the public repository. GitHub remains the contact link.

## 2026-12-29 — Node 22 and a current Wrangler to clear Dependabot alerts (dk-6e8aadd1)

**Decision.** `.node-version` moves from 20 to 22 and Wrangler is pinned at 4.177.0 (needs Node
22.19+). `eslint-config-prettier` is removed: the only enabled rule it turned off,
`no-unexpected-multiline`, is now one line in `eslint.config.js`.

**Why.** Patched `undici` and `sharp` only come with Wrangler releases that dropped Node 20, which is
also end-of-life.

**Rejected.** `overrides` under Wrangler 4.86 — keeps an unmaintained Node and runs Miniflare against
dependency versions it was not built with. Removing `eslint-plugin-react` — about a quarter of the
lockfile, but it would drop JSX lint checks such as `jsx-key`.

## 2026-12-25 — Keep private reviews outside Pages

The [review Worker](REVIEW.md) checks a signed Access assertion and the owner's identity before reading KV. Keeping files out of Pages also keeps them off public deployment aliases. A script-blocking CSP limits galleries to static content. A dedicated KV-only publisher writes the item record after all files succeed, so partial uploads stay off the index. KV's native 60-day expiration avoids a pruning service. Only the separate setup token can change Access or deploy the Worker.

## 2026-10-15 — Production deploy moved to a CI-gated GitHub Actions job

**Decision.** `ci.yml` gains a `deploy` job (`needs: check`, push to `master` only, concurrency group
`production-deploy`, `contents: read`) that runs `npm run build` and publishes `dist/` with
`cloudflare/wrangler-action@v3` (`pages deploy dist --project-name=dirtyredz-com --branch=master`).
It rebuilds instead of passing an artifact: simpler, same commit and lockfile. `public/_redirects`
is copied from `public/` into `dist/` by Vite, so the SPA fallback still ships.

**Owner-side setup (not in the repo).** Cloudflare API token with "Cloudflare Pages: Edit" as GitHub
secret `CLOUDFLARE_API_TOKEN`; account ID as `CLOUDFLARE_ACCOUNT_ID`; Pages automatic production
deployments disabled in the dashboard (done 2026-10-15, after the first Actions deploy succeeded). Without the
secrets `deploy` fails while `check` still runs.

**Why.** Supersedes the "CI only reports" limitation of the entry below: a red check should stop a
broken build reaching production.

**Rejected.** Leaving deploy ungated (CI would stay advisory); a branch-promotion flow (a deploy
branch fed from `master` after green CI), which adds a branch to maintain for one developer.

---

## 2026-10-15 — ESLint, Prettier and GitHub Actions CI

**Decision.** ESLint 9 flat config (react, react-hooks, react-refresh, eslint-config-prettier last),
Prettier (no semicolons, single quotes, width 100, matching existing code) and `.editorconfig`.
`.github/workflows/ci.yml` runs `npm ci`, `format:check`, `lint`, `test`, `build` on push and PR to
`master`. `react/prop-types` is off (plain JS, no prop-types). `public/` is Prettier-ignored.

**Why.** Cheap guards against style drift and broken builds on a repo with few other checks.
Supersedes the "no linter" half of the 2026-08-19 entry.

**Known limitation (resolved by the CI-gated deploy entry above).** CI only reported at first.
Cloudflare Pages still deploys every push to `master` via its Git integration, so a red CI run
does not block a deploy unless branch protection or a CF build watch is configured.

**Rejected.** A typechecker (no TS in the repo); a CI deploy step (CF Pages already deploys) — reversed the same day, see the CI-gated deploy
entry above.

---

## 2026-10-13 — `node:test` for logic in `lib/` (partly reverses "No test runner")

**Decision.** `npm test` runs Node's built-in `node:test` runner over `src/lib/*.test.mjs`. It has no
dependency and no config. The first file, `src/lib/github.test.mjs`, covers the pagination added to
`fetchLiveItems()` (dk-a6af2fff) with a mocked `fetch`. Tests are for real logic in `src/lib/`,
not for rendering. The "no linter" half of the 2026-08-19 entry stood until the 2026-10-15 ESLint/Prettier/CI entry superseded it.

**Why.** The 2026-08-19 entry named its own trigger: real logic accumulating in `lib/github.js`.
Pagination is logic that can fail silently (a dropped repo, a runaway loop), and you can't see it in a
render. A built-in runner gives the repo a sub-second fast gate at no maintenance cost.

**Rejected.** Vitest/Jest: a dependency and config for four tests. Dropping the test: that
would leave pagination unverified, with nothing to show if it broke.

---

## 2026-10-13 — Private project cards carry descriptions

**Decision.** Private entries in `src/data/manual.js` now each carry an owner-approved `blurb`,
`year` and `stack` (via `priv(title, { blurb, year, stack })`). This supersedes the 2026-09-07
ruling that private repos be shown by name only. Six private repos with nothing worth showing
(dr_pet_needs, starbucks_take_home, GrytFit-app, DirtyBot, api.dirtyredz.com,
Moonlight-Peaks-Agentic-Modding) were removed rather than described. Docket: dk-12eef7a8.

**Why.** Owner request: name-only cards told a visitor nothing. The text is hand-written, so
nothing private leaks beyond what the owner approved.

**Rejected.** Pulling descriptions from the private repos at runtime (the client has no token).

---

## 2026-10-13 — Vite 6 and `react-router` 7, in library mode

**Decision.** The site moved from Vite 5.4 to 6.4.4 and from `react-router-dom` 6 to
`react-router` 7.18.4. The router stays in declarative library mode (`BrowserRouter` in
`main.jsx`, `<Routes>` in `App.jsx`, `Link`/`NavLink` elsewhere) and is imported directly
from `react-router`. `react-router-dom` is now a retired import path. Docket: dk-406039fa.

**Why.** Both upgrades were security-driven: Dependabot alerts on vite, esbuild and
source-map-js (two of them high) and on react-router, whose fixes exist only on the new
majors. For this SPA each upgrade was mechanical: no config change for Vite, and an
import-path swap for the router. Both were verified by build and a browser click-through.

**Rejected.** Router v7 framework mode (file routes, loaders, SSR), since the site has no
data loading or server to use them. Keeping `react-router-dom@7` as a re-export shim, since it
is a second name for the same package. A router wrapper module, since six direct
importers is fine for a six-page site.

---

## 2026-09-07 — One `REPO_OVERRIDES` map, not parallel maps per axis

**Decision.** Per-repo hand overrides live in a single map keyed by repo name:
`REPO_OVERRIDES = { name: { category, game, title, blurb, modPage } }`.

**Why.** It started as separate `name → category`, `name → game`, `name → blurb` maps. When
a fourth axis (`title`) appeared in `64e49b3`, a repo's overrides were spread across four
lookups in four places, and adding an axis meant adding a map. One map means one lookup and
one place to read a repo's full story.

**Rejected.** Keeping parallel maps — cheap diff at the time, but the cost compounds per
axis. A per-repo config file — real overkill at ~10 overrides.

**Note.** `modPage` is `{ label, href }` rather than a per-host field, so a new mod host
(Nexus, Factorio Mod Portal, Boxelware forum) adds a row, not a map. Reviewed 2026-09-17
and confirmed still cohesive, not a grab-bag.

---

## 2026-08-19 — Auto-pull the portfolio from the GitHub API

**Decision.** The site fetches public repos at runtime and classifies each as a mod or a
project by heuristics, rather than reading a hand-maintained list (`a43836f`).

**Why.** A hand-maintained portfolio is always out of date, because updating it is a
separate chore from doing the work. Pushing a repo _is_ the update.

**Rejected.**

- _Hand-maintained lists_ — the previous design; the thing being fixed.
- _Build-time fetch_ — would pin content to deploy time and require a rebuild per repo
  change, losing the main benefit.
- _A server or serverless proxy_ — would solve rate limiting and allow a token, but adds
  infrastructure to a site whose entire appeal is having none.

**Consequences.** Runtime dependency on a third-party API from the browser; per-IP rate
limiting; the need for a fallback path and for heuristics that can be wrong. All live and
documented in [`GOTCHAS.md`](GOTCHAS.md).

---

## 2026-08-19 — Unauthenticated API, no token in the bundle

**Decision.** Call GitHub with no credentials, accepting 60 requests/hour per IP.

**Why.** A token embedded in a static bundle is a published token. There is no server to
hold one.

**Rejected.** Shipping a scoped read-only token — still public, still harvestable. Adding a
proxy to hold it — rejected above, adds infrastructure.

**Consequences.** Rate limiting is a real failure mode, which forces the fallback design
below.

---

## 2026-08-19 — Fall back to bundled snapshots, not to a stale cache

**Decision.** When the API fails, serve the committed lists in `src/data/mods.js` and
`src/data/projects.js`, and flag it with `usingFallback`.

**Why.** The site must render something true-ish offline, on a rate limit, or if GitHub is
down. Bundled data ships with the app and cannot itself fail.

**Rejected.** Serving the last cached response — the cache may be empty on a first
visit (`localStorage`), and an expired entry is deliberately discarded. Rendering an error
state — a portfolio showing an error is worse than one showing slightly old content.

**Consequences.** The snapshots drift silently, since nothing regenerates them. Accepted
knowingly; see [`GOTCHAS.md`](GOTCHAS.md) and dk-77bae980 (fixed: `npm run gen:fallback`, 7a4e059).

**Update 2026-10-13.** The snapshots are now generated by `scripts/generate-fallback.mjs`
(`npm run gen:fallback`), reusing `fetchLiveItems`/`splitRepos` so they match the live
classification; run manually and committed like a lockfile (dk-77bae980).

**Update 2026-10-13 (cache).** The cache in front of the API moved from `sessionStorage` to
`localStorage` (key `dr_gh_repos_v2`, 30-minute TTL unchanged), so a returning visitor or a new tab
reuses a fresh response instead of spending GitHub's 60-requests/hour-per-IP budget. The fallback
decision itself is unchanged: an expired entry is still discarded, never served stale (dk-517a7ebf).

---

## 2026-08-19 — Manual entries merged in, winning on title collision

**Decision.** `src/data/manual.js` holds entries that are not public GitHub repos (private
work, off-GitHub projects). They merge ahead of fetched repos and override any public repo
sharing a title (`5664a70`, extended in `64e49b3`).

**Why.** Not everything worth showing is a public repo. Manual-wins means a hand-written
description can always correct the auto-pulled one.

**Rejected.** Making everything manual — defeats the auto-pull. A separate "private" page —
fragments the portfolio over an implementation detail.

---

## 2026-08-19 — Cloudflare Pages, with the SPA fallback in-repo

_Superseded in part by 2026-10-15 (CI-gated deploy)._

**Decision.** Deploy to Cloudflare Pages, project `dirtyredz-com`, production branch
`master`. Node pinned via `.node-version`; SPA fallback via `public/_redirects` (`1be1b7e`).

**Why.** Static hosting with a free tier and Git-push deploys, which suits a repo with no
backend.

**Rejected.** Netlify — a `netlify.toml` lingered until `30d6608` and was removed as dead
config once the deploy docs were corrected.

**Consequences.** Build command, output directory and production branch live in the
Cloudflare dashboard, not in any repo file. Grepping for deploy config finds only
`_redirects` and `.node-version`.

---

## 2026-08-19 — Rebuild on Vite + React 18; drop Create React App

**Decision.** Rebuild the site from scratch as Vite 5 + React 18 (`2e84d85`, shipped as
`package.json` v3.0.0).

**Why.** The prior incarnation was CRA, whose maintenance had stalled by 2023. The repo's
2020–2023 history is almost entirely Dependabot bumps against `react-scripts` and its
transitive tree (`44359af`, `63590b3`, `2d307e1`). The dependency surface cost more upkeep
than the site itself did.

**Rejected.** Incremental migration off CRA — the site was small enough that a rebuild was
cheaper. Next.js — SSR/SSG solves problems this site does not have.

---

## 2026-08-19 — Plain CSS with custom properties; no framework, no CSS-in-JS

**Decision.** Design tokens as CSS variables at the top of `src/styles/global.css`; page and
component CSS co-located beside its JSX.

**Why.** No build-time styling dependency, no runtime styling cost, and tokens in one file
give theming without a system.

**Rejected.** _styled-components_ — actually adopted in 2018 (`f76f487`, "Transition to
Styled Components") and dropped in the rebuild; a runtime CSS-in-JS dependency was not
earning its place. Tailwind and similar — a class vocabulary to learn for a five-page site.

---

## 2026-08-19 — No state management library

**Decision.** Component state plus one custom hook (`useGithub`). No Redux, no Zustand, no
Context for app state.

**Why.** There is one piece of shared async state and one consumer pattern. A store would be
ceremony.

**Rejected.** _Redux_ — used in 2018 and already abandoned once in favour of Context
(`b37c2bd`, "Swapped redux for context"); the rebuild dropped that too.

---

## 2026-08-19 — No test runner and no linter

_Superseded in part by 2026-10-13 (`node:test`) and 2026-10-15 (ESLint/Prettier/CI)._

**Decision.** Ship with `npm run build` as the only automated check.

**Why.** A static personal portfolio with no backend, no auth and no business logic. The
cost of maintaining a test suite exceeded its value to a single developer who sees every
change rendered.

**Rejected.** ESLint — present in 2018 and visibly a source of friction then (`02e44f5`
"LINTING!!!!!!!!!!", `a9e9d08` "ESLINTING!!!!!!!!!!!!", `ad79950` "This is why i should have
my eslint active...."). Vitest/Jest — never adopted.

**Consequences.** Accepted in full, and the main reason [`GOTCHAS.md`](GOTCHAS.md) exists.
The classification heuristics in `lib/github.js` are the one place with real logic and no
coverage; if that file grows, revisit. Recorded in the watch list below, with "real logic accumulates in `lib/github.js`" as the trigger.

---

## 2026-08-19 — Link GitHub only; no social media

**Decision.** One external link, to GitHub (`2573cad` removed the rest).

**Why.** The owner is not on social media. `src/data/site.js` states it plainly: "Not on
social media. The only place to find me elsewhere is my code."

---

## Rejected / not doing (do not re-raise)

Moved from the old backlog watch list on 2026-10-05. Each was examined by the 2026-09-17 review and judged correct as it stands; the last column is the trigger that changes that.

| Item                                                            | Verdict                                                                                                                                                                                                                                                                                    | Trigger to revisit                                                                                                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Splitting `lib/github.js` into client + classifier              | **Not yet.** The two jobs are ~35 and ~65 lines inside a ~243-line file (typedef and timeout added ~40; the `fetchLiveItems()` extraction is since done, dk-9e99a9a0) and share the same `REPO_OVERRIDES`/`blob()` helpers — splitting today yields two files that always change together. | The classifier grows materially. (The `fetchLiveItems()` extraction under a thin cached `fetchRepos()` wrapper is done; the `useCache` flag is gone.) |
| Renaming `src/lib/` to `src/github/`                            | **Leave it.** The topology lens flagged `lib/` as a generic bucket; Codex overruled — the folder has a precise responsibility in STRUCTURE.md's authoritative Layout, and a second client is not required to justify a conventional external-integration boundary.                         | A second external-service client appears. Then split by responsibility.                                                                               |
| Extracting the `usingFallback` / empty-state block              | **Leave it.** Two four-line call sites in `Mods.jsx` and `Projects.jsx`. Both the abstraction lens and Codex explicitly declined to extract at this size.                                                                                                                                  | A third list page adopts the pattern.                                                                                                                 |
| `src/data/` mixing hand-authored content with offline snapshots | **Leave it (re-confirmed after the generator landed, 7a4e059).** `mods.js` / `projects.js` are now generated artefacts with a GENERATED header; `site.js` / `manual.js` stay hand-edited; one folder, headers mark which is which (see `STRUCTURE.md`).                                    | More generated files appear — then split into `src/data/generated/`.                                                                                  |
| `categorize()` running twice per repo                           | **Leave it.** Harmless at this scale.                                                                                                                                                                                                                                                      | Expensive logic is added to the classifier.                                                                                                           |

## Pre-2026 (inferred from history, not decisions of the current codebase)

- **2018-09** — migrated to **Gatsby v2** (`082e1d6`), with MDX content and markdown-driven
  project pages (`cb84314`, `6d08f4d`). Later replaced by CRA, then by the Vite rebuild.
- **2018-09** — substantial effort spent on **IE11 support** (`19127df`, `345ead9`,
  `029fbb8`) before abandoning it (`a5eb4bb`, "Ignoring ie11 for the moment"). No polyfills
  or legacy build targets survive today.
