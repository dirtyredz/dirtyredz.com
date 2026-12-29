# FEATURES — dirtyredz.com

What the site actually does. Status is `live` unless noted.

## Routes

| Route                           | Page                 | What it shows                                                                   |
| ------------------------------- | -------------------- | ------------------------------------------------------------------------------- |
| `/`                             | `Home.jsx`           | Workflow, two tests of the process and three selected projects                  |
| `/how-i-work`                   | `HowIWork.jsx`       | Six steps, the narrowed request and the missed update at `#evidence`            |
| `/case-studies/stand-in`        | `StandIn.jsx`        | Saved-job check before merge                                                    |
| `/case-studies/agentic-harness` | `AgenticHarness.jsx` | Roles, gates and the path back to the developer                                 |
| `/case-studies/command-deck`    | `CommandDeck.jsx`    | Session supervision, decision flow and links to both outcomes                   |
| `/mods`                         | `Mods.jsx`           | All mods & servers, grouped by game                                             |
| `/projects`                     | `Projects.jsx`       | Selected work, private case links, manual project write-ups and the GitHub feed |
| `/about`                        | `About.jsx`          | Bio — Marine vet, self-taught dev, the story behind the name                    |
| `*`                             | `NotFound.jsx`       | 404                                                                             |

Home and Projects share golem, Docket and computer-use in that order. Manual projects carry a native disclosure or a case link. The 471-second story also appears on Home at `#update`.

## Capabilities

| Capability                        | Where                         | Notes                                                                                                                           |
| --------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **GitHub auto-pull**              | `lib/github.js`               | Fetches public repos at runtime; the site updates itself when you push. The defining feature.                                   |
| **Mod vs project classification** | `categorize()`                | Topic → fork → language → keyword precedence. Heuristics are data, so a new rule is one line.                                   |
| **Game detection**                | `detectGame()`                | Avorion, Skyrim SE, Moonlight Peaks, Factorio, The Sims 4; falls back to a language guess, then the literal `'Game'`.           |
| **Per-repo overrides**            | `REPO_OVERRIDES`              | Force a category, game, title, blurb, or mod-page link when the heuristics get it wrong.                                        |
| **Mod-host deep links**           | `modPage` override            | Links a mod to where players actually get it — Nexus, Factorio Mod Portal, Boxelware/Avorion forum. Leads the link list.        |
| **Manual & private entries**      | `data/manual.js`              | Public overrides and private descriptions. Merges ahead of fetched repos; wins on title collision.                              |
| **Offline fallback**              | `data/mods.js`, `projects.js` | Generated (`npm run gen:fallback`) bundled snapshots served when the API fails, with a `usingFallback` notice. See dk-77bae980. |
| **Response caching**              | `localStorage`                | 30-min TTL, shared across tabs and visits. See [`GOTCHAS.md`](GOTCHAS.md).                                                      |
| **Loading skeletons**             | `CardSkeleton`                | Mirrors `Card`'s DOM so layout does not shift on load.                                                                          |
| **Scroll-reveal animation**       | `useReveal.js`                | IntersectionObserver; progressive enhancement.                                                                                  |
| **Mobile navigation**             | `Nav.jsx`                     | Always-visible links wrap on small screens. About and Mods stay in the footer.                                                  |
| **Scroll reset on navigate**      | `ScrollToTop` in `App.jsx`    | Scroll to the fragment target when present, otherwise reset to the top.                                                         |
| **SPA deep links**                | `public/_redirects`           | Makes `/mods` resolve on a static host. Load-bearing.                                                                           |

## Deliberately absent

Not gaps — choices. See [`DECISIONS.md`](DECISIONS.md).

- The portfolio has no backend, database or auth. A separate [owner-only review Worker](REVIEW.md) serves temporary galleries.
- No typechecker; ESLint + Prettier + CI added 2026-10-15, `npm test` (node:test) covers `lib/github.js` pagination
- No state management library
- No CSS framework or CSS-in-JS
- No social links beyond GitHub
- No analytics
- No blog or CMS _(Gatsby + MDX had one in 2018; dropped in the rebuild)_
