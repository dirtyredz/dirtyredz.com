<#
.SYNOPSIS
Plan the owner-only review Worker. Use -Live for provisioning and deployment.
#>
param([switch]$DryRun, [switch]$Live)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$worker = "$root/review-worker"
$wrangler = "$root/node_modules/wrangler/bin/wrangler.js"

function Invoke-ReviewApi($Path, $Body) {
    $params = @{
        Uri = "https://api.cloudflare.com/client/v4/accounts/$env:CLOUDFLARE_ACCOUNT_ID/$Path"
        Headers = @{ Authorization = "Bearer $env:CLOUDFLARE_API_TOKEN" }
        MaximumRedirection = 0
        TimeoutSec = 45
    }
    if ($Body) {
        $params.Method = 'Post'
        $params.Body = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Depth 12 -Compress))
        $params.ContentType = 'application/json'
    }
    $response = Invoke-RestMethod @params
    if ($response.success -ne $true -or $response.result_info.total_pages -gt 1 -or
        $response.result_info.total_count -gt $response.result.Count) { throw 'API' }
    $response.result
}

function Get-ReviewDomains($App) {
    @($App.domain) + @($App.self_hosted_domains) + @($App.destinations | ForEach-Object { $_.uri }) |
        Where-Object { $_ } | Sort-Object -Unique
}

function Set-ReviewAccess {
    $domains = @('dirtyredz.com/review', 'www.dirtyredz.com/review')
    $name = 'Private reviews'
    $apps = @(Invoke-ReviewApi 'access/apps?per_page=100' | Where-Object {
        $_.name -eq $name -or ((Get-ReviewDomains $_) -match '^(www\.)?dirtyredz\.com/review(/|$)')
    })
    if ($apps.Count -gt 1 -or ($apps.Count -and $apps[0].name -ne $name)) { throw 'overlap' }
    $otp = @(Invoke-ReviewApi 'access/identity_providers' | Where-Object type -eq 'onetimepin')
    if (!$otp.Count -and !$apps.Count) {
        $otp = @(Invoke-ReviewApi 'access/identity_providers' @{ name = 'One-time PIN'; type = 'onetimepin'; config = @{} })
    }
    if ($otp.Count -ne 1 -or !$otp[0].id) { throw 'provider' }
    $provider = $otp[0].id
    if (!$apps.Count) {
        $app = Invoke-ReviewApi 'access/apps' @{
            name = $name
            type = 'self_hosted'
            domain = $domains[0]
            destinations = @($domains | ForEach-Object { @{type = 'public'; uri = $_} })
            app_launcher_visible = $false
            allowed_idps = @($provider)
            policies = @(@{
                name = 'Owner'
                decision = 'allow'
                precedence = 1
                include = @(@{email = @{email = $env:REVIEW_OWNER}})
            })
        }
    } else { $app = $apps[0] }
    if (!$app.id) { throw 'application' }
    $path = "access/apps/$($app.id)"
    $actual = Invoke-ReviewApi $path
    $policies = @(Invoke-ReviewApi "$path/policies")
    $policy = $policies[0]
    if ($actual.name -ne $name -or $actual.type -ne 'self_hosted' -or !$actual.aud -or
        $actual.app_launcher_visible -ne $false -or
        ((Get-ReviewDomains $actual) -join ',') -ne ($domains -join ',') -or
        ($actual.allowed_idps -join ',') -ne $provider -or
        $policies.Count -ne 1 -or $policy.decision -ne 'allow' -or
        $policy.include.Count -ne 1 -or $policy.include[0].email.email -ne $env:REVIEW_OWNER -or
        $policy.exclude.Count -or $policy.require.Count -or
        # The Worker verifies RS256 only, and no path may skip Access.
        ($actual.assertion_alg -and $actual.assertion_alg -cne 'RS256') -or
        @($actual.destinations | ForEach-Object { $_.overrides } | Where-Object { $_ }).Count) { throw 'readback' }
    $actual.aud
}

function Install-ReviewWorker($Config, $Audience) {
    $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
    $settings = @{OWNER = $env:REVIEW_OWNER; ISSUER = $env:REVIEW_ISSUER; AUDIENCE = $Audience}
    $settings | ConvertTo-Json -Compress | & node $wrangler secret bulk --config $Config *> $null
    if ($LASTEXITCODE) { throw 'secrets' }
    & node $wrangler deploy --config $Config *> $null
    if ($LASTEXITCODE) { throw 'deploy' }
}

function Start-ReviewSetup {
    $config = Get-Content -Raw -LiteralPath "$worker/wrangler.jsonc" | ConvertFrom-Json
    if ($Live -and $DryRun) { throw 'arguments' }
    if (!$Live) {
        Write-Output 'Dry run: verify OTP and owner policy, bind KV, set secrets and deploy with previews disabled'
        $config.routes.pattern
        & node $wrangler deploy --dry-run --config "$worker/wrangler.jsonc" *> $null
        if ($LASTEXITCODE) { throw 'bundle' }
        return
    }
    if (!$env:CLOUDFLARE_ACCOUNT_ID -or !$env:CLOUDFLARE_API_TOKEN -or
        $env:REVIEW_ISSUER -cnotmatch '^https://[a-z0-9-]+\.cloudflareaccess\.com$' -or
        $env:REVIEW_OWNER -notmatch '^[^\s@]+@[^\s@]+$' -or !(Test-Path $wrangler)) { throw 'settings' }

    $audience = Set-ReviewAccess
    $title = (Get-Content -Raw -LiteralPath "$PSScriptRoot/namespace.json" | ConvertFrom-Json).title
    $spaces = @(Invoke-ReviewApi 'storage/kv/namespaces?per_page=1000' | Where-Object title -eq $title)
    if (!$spaces.Count) {
        $spaces = @(Invoke-ReviewApi 'storage/kv/namespaces' @{title = $title})
    }
    if ($spaces.Count -ne 1 -or !$spaces[0].id) { throw 'namespace' }
    $config.kv_namespaces[0].id = $spaces[0].id
    $temp = "$worker/.tmp"
    New-Item -ItemType Directory -Force -Path $temp | Out-Null
    $config.main = "../$($config.main)"
    $file = "$temp/$([guid]::NewGuid()).json"
    try {
        $config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $file -Encoding Ascii
        Install-ReviewWorker $file $audience
    } finally {
        Remove-Item -LiteralPath $file -ErrorAction SilentlyContinue
    }
}

$previous = @{}
foreach ($key in 'WRANGLER_SEND_METRICS','WRANGLER_LOG_PATH','WRANGLER_LOG_SANITIZE','CI') {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key)
}
try {
    $env:WRANGLER_SEND_METRICS = 'false'
    $env:WRANGLER_LOG_PATH = "$root/.tmp/wrangler.log"
    $env:WRANGLER_LOG_SANITIZE = 'true'
    $env:CI = 'true'
    $logs = "$root/.tmp/owner-runs"
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    $log = "$logs/setup-$([guid]::NewGuid()).log"
    Start-ReviewSetup
    "$(Get-Date -Format o) Live=$($Live.IsPresent) OK" | Set-Content -LiteralPath $log
    Write-Output 'OK'
} catch {
    if ($log) { "$(Get-Date -Format o) FAILED" | Set-Content -LiteralPath $log -ErrorAction SilentlyContinue }
    Write-Output 'FAILED'
    exit 1
} finally {
    foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key]) }
}
