# Private reviews

Use Node 20 and PowerShell. Run `npm ci` in the repo and `npm install --prefix scripts/review` for the isolated, pinned publishing and deployment tools. The latter enables the Markdown test and Wrangler's local bundle check. Pages continues to deploy only `dist/`.

## Plan and run

```powershell
./scripts/review/setup.ps1 -DryRun
./scripts/review/publish.ps1 -Project sample -Path '<file-or-directory>'
```

Both default to dry runs. For live runs use only the approved vault runner (`onepassword-vault.run_with_secrets`) to inject the settings below and replace `-DryRun` with `-Live`. Run setup once and again for Worker changes. Publish independently. Check the final `OK` or `FAILED` and redacted logs under `.tmp/owner-runs/`. Keep URLs, inputs, diagnostics and credentials out of Git.

| Operation | Injected environment                                                                                                                              | Dedicated durable token permissions                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setup     | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `REVIEW_ISSUER` (HTTPS team origin without trailing slash), `REVIEW_OWNER` (owner login address) | Target account — Workers Scripts Edit, Workers KV Storage Edit, Access: Apps and Policies Edit, Access: Organizations, Identity Providers, and Groups Edit. Target zone — Workers Routes Edit and Zone Read for Wrangler zone lookup. |
| Publish   | `CLOUDFLARE_ACCOUNT_ID`, `REVIEW_PUBLISH_TOKEN`                                                                                                   | Target account — Workers KV Storage Edit only. This permission covers every namespace in the account.                                                                                                                                 |

Keep both tokens separate from Pages and other projects. Rotate each in the vault independently. Setup temporarily sets and restores `CI`, `WRANGLER_LOG_PATH` and `WRANGLER_SEND_METRICS`. It reuses or creates One-time PIN, verifies a single hidden owner-only Access app on both hosts, binds the dedicated namespace and sends the owner, issuer and app audience to Wrangler through stdin. If readback differs, inspect Access before retrying. Check for more specific Access paths that could override inheritance.

## Publishing and commissioning

Use a lowercase alphanumeric project with optional internal hyphens. Select a trusted static folder or one file. HTML, Markdown, CSS, PNG, JPEG, WebP and GIF are eligible. Links on disk, hidden entries and generators are skipped. Markdown escapes raw HTML. Scripts and external subresources are blocked. Keep references relative. The publisher sends one asset batch, so stay within [KV limits](https://developers.cloudflare.com/kv/platform/limits/).

Open the printed live URL or choose a recent item at `/review`. The Files link includes unlinked notes. Refresh after KV propagation. Each key expires independently after 60 days, including files from incomplete uploads.

Before sharing any material, check proxied apex and www, anonymous and non-owner denial on the index and direct files, owner PIN login on a phone, and expiration on both files and item records. Confirm Pages aliases reveal no content and Worker and preview aliases are disabled. To withdraw service remove the four Worker routes while keeping Access in place. Redeploy a known-good version through setup to restore it.
