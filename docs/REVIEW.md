# Private reviews

Use Node 22 (22.19 or later) and PowerShell. Run `npm ci` in the repo; it installs the pinned publishing and deployment tools. Pages continues to deploy only `dist/`.

## Mint the tokens (owner, once)

```powershell
./scripts/review/mint-tokens.ps1 -AccountId <account-id> -ZoneId <zone-id> -Live
```

It asks for a throwaway token made from the "Create additional tokens" template at <https://dash.cloudflare.com/profile/api-tokens> and for your login email. It mints `dirtyredz-review-setup` and `dirtyredz-review-publish`, stores them with the account ID, Access issuer and owner in the 1Password item `dirtyredz-review` (vault `Agents`) and deletes the throwaway token. It refuses to run if that item exists. Omit `-Live` for a dry run.

## Plan and run

```powershell
./scripts/review/setup.ps1 -DryRun
./scripts/review/publish.ps1 -Project sample -Path '<file-or-directory>'
```

Both default to dry runs. Agents run live through `onepassword-vault` `run_with_secrets` with `cwd` set to the repo root. Run setup once and again for Worker changes. Publish independently. Check the final `OK` or `FAILED` and redacted logs under `.tmp/owner-runs/`. Keep URLs, inputs, diagnostics and credentials out of Git.

Setup:

```json
{
  "command": "./scripts/review/setup.ps1 -Live",
  "env": {
    "CLOUDFLARE_ACCOUNT_ID": "op://Agents/dirtyredz-review/account-id",
    "CLOUDFLARE_API_TOKEN": "op://Agents/dirtyredz-review/setup-token",
    "REVIEW_ISSUER": "op://Agents/dirtyredz-review/issuer",
    "REVIEW_OWNER": "op://Agents/dirtyredz-review/owner"
  }
}
```

Publish:

```json
{
  "command": "./scripts/review/publish.ps1 -Project <project> -Path '<file-or-directory>' -Live",
  "env": {
    "CLOUDFLARE_ACCOUNT_ID": "op://Agents/dirtyredz-review/account-id",
    "REVIEW_PUBLISH_TOKEN": "op://Agents/dirtyredz-review/publish-token"
  }
}
```

| Operation | Injected environment                                                                                                                              | Dedicated durable token permissions                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setup     | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `REVIEW_ISSUER` (HTTPS team origin without trailing slash), `REVIEW_OWNER` (owner login address) | Target account — Workers Scripts Edit, Workers KV Storage Edit, Access: Apps and Policies Edit, Access: Organizations, Identity Providers, and Groups Edit. Target zone — Workers Routes Edit and Zone Read for Wrangler zone lookup. |
| Publish   | `CLOUDFLARE_ACCOUNT_ID`, `REVIEW_PUBLISH_TOKEN`                                                                                                   | Target account — Workers KV Storage Edit only. This permission covers every namespace in the account.                                                                                                                                 |

Keep both tokens separate from Pages and other projects. Rotate each in the vault independently. Setup temporarily sets and restores `CI`, `WRANGLER_LOG_PATH` and `WRANGLER_SEND_METRICS`. It reuses or creates One-time PIN, verifies a single hidden owner-only Access app on both hosts (RS256 assertions, no public path overrides; sessions last 720h, and an older app or owner policy is updated in place), binds the dedicated namespace and sends the owner, issuer and app audience to Wrangler through stdin. If readback differs, inspect Access before retrying. Check for more specific Access paths that could override inheritance.

## Publishing and commissioning

Use a lowercase alphanumeric project with optional internal hyphens. Select a trusted static folder or one file. HTML, Markdown, CSS, PNG, JPEG, WebP and GIF are eligible. Links on disk, hidden entries and generators are skipped. Markdown escapes raw HTML. Scripts and external subresources are blocked. Keep references relative. The publisher sends one asset batch, so stay within [KV limits](https://developers.cloudflare.com/kv/platform/limits/).

Open the printed live URL or choose a recent item at `/review`. The Files link includes unlinked notes. Refresh after KV propagation. Each key expires independently after 60 days, including files from incomplete uploads.

Before sharing any material, check proxied apex and www, anonymous and non-owner denial on the index and direct files, owner PIN login on a phone, and expiration on both files and item records. Confirm Pages aliases reveal no content and Worker and preview aliases are disabled. To withdraw service remove the two Worker routes while keeping Access in place. Redeploy a known-good version through setup to restore it.
