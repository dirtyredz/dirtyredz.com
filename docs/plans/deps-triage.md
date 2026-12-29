# Dependabot triage and package trim (dk-6e8aadd1)

## Owner asks (verbatim)

| Ask                                                                                                                                                                                  | Check                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| "That's also get some more work done on dirtyreds.com I saw you push a ticket back for some packages use take a look at those and see where we can downsize and what we need to fix" | Downsize: package review in docs/items/dk-6e8aadd1.md. Fix: per-alert table there, plus Validation below. |

## Chosen scope

- Triage all 39 alerts and record each one: kept.
- Remove unused or trivially replaceable packages: kept.
- Patch upgrades, and Wrangler 4.177.0 on Node 22 (needed for undici and sharp): kept.
- knip in the fast gate: deferred to dk-da7eb2e2.

## Validation

Baseline SHA `1b5153a`, candidate: `deps-triage` HEAD. The validator measures both itself.

1. **Alerts.** For all 39 open Dependabot alerts (by alert number), every installed version of the package in `package-lock.json` is checked against the alert's vulnerable range. Target: 39 affected at baseline (or the measured number), 0 at the candidate. `npm audit` reports 0 at the candidate.
2. **Site behaves the same.** Build both and serve with `vite preview`. In a headless browser, load `/`, `/mods`, `/projects`, `/about` and an unknown route, and follow the nav links client-side. Target: same rendered headings, links and card titles, and no new console errors.
3. **/review unchanged.** `src/review/` and `review-worker/` have no diff; Worker tests pass; `wrangler deploy --dry-run` bundles at both SHAs. CI does not deploy the Worker, so the push cannot change the live Access login. Read-only anonymous GET of the live `/review` is denied or redirected to Access login, recorded before the push.
4. **Post-apply check.** After the push: the CI deploy succeeds, the live routes return 200 with the new assets, and the anonymous GET of `/review` gives the same result as in step 3. Owner login is not testable by an agent; the Worker and Access settings are untouched.
