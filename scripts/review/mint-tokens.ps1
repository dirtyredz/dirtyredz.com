<#
.SYNOPSIS
Owner-run, one time: mint the two review tokens and store them in 1Password. -DryRun is the default; only -Live acts.
#>
param([string]$AccountId, [string]$ZoneId, [switch]$DryRun, [switch]$Live)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$vault = 'Agents'
$item = 'dirtyredz-review'

function Write-ReviewStep($Text) {
    $script:step = $Text
    Add-Content -LiteralPath $script:log -Value "$(Get-Date -Format o) $Text"
    Write-Host $Text
}

function Invoke-CloudflareApi($Token, $Path, $Method = 'Get', $Body) {
    $params = @{
        Uri = "https://api.cloudflare.com/client/v4/$Path"
        Method = $Method
        Headers = @{ Authorization = "Bearer $Token" }
        MaximumRedirection = 0
        TimeoutSec = 45
    }
    if ($Body) {
        $params.Body = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Depth 12 -Compress))
        $params.ContentType = 'application/json'
    }
    $response = Invoke-RestMethod @params
    if ($response.success -ne $true) { throw 'API' }
    $response.result
}

function Get-PermissionPolicy($Groups, $Scope, $Resource, $Names) {
    $selected = @(foreach ($name in $Names) {
        $match = @($Groups | Where-Object { $_.name -ceq $name -and $_.scopes -contains $Scope })
        if ($match.Count -ne 1) { throw 'permission' }
        @{ id = $match[0].id }
    })
    @{ effect = 'allow'; resources = @{ $Resource = '*' }; permission_groups = $selected }
}

function Read-Masked($Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    (New-Object Net.NetworkCredential('', $secure)).Password.Trim()
}

function Get-ReviewIssuer($Token) {
    # A new token can take a few seconds to reach every edge.
    for ($attempt = 1; ; $attempt++) {
        try {
            $domain = (Invoke-CloudflareApi $Token "accounts/$AccountId/access/organizations").auth_domain
            if ($domain -cnotmatch '^[a-z0-9-]+\.cloudflareaccess\.com$') { throw 'issuer' }
            return "https://$domain"
        } catch {
            if ($attempt -ge 5) { throw }
            Start-Sleep -Seconds 3
        }
    }
}

function Start-TokenMint {
    if ($Live -and $DryRun) { throw 'arguments' }
    if (!$Live) {
        Write-ReviewStep "Dry run: would check op and that $vault/$item is absent"
        Write-ReviewStep 'Dry run: would prompt for a throwaway token and the owner login email'
        Write-ReviewStep "Dry run: would mint $item-setup and $item-publish, store them in $vault/$item and delete the throwaway token"
        return
    }
    if ($AccountId -cnotmatch '^[0-9a-f]{32}$' -or $ZoneId -cnotmatch '^[0-9a-f]{32}$') { throw 'arguments' }

    Write-ReviewStep 'Checking 1Password'
    if (!(Get-Command op -ErrorAction SilentlyContinue)) { throw 'op missing' }
    $listed = & op item list --vault $vault --format json
    if ($LASTEXITCODE) { throw 'op list' }
    if (@($listed | Out-String | ConvertFrom-Json | ForEach-Object { $_ } | Where-Object title -eq $item).Count) {
        throw 'item exists'
    }

    Write-Host 'Open https://dash.cloudflare.com/profile/api-tokens'
    Write-Host 'Create a token from the template "Create additional tokens" and paste it below.'
    $bootstrap = Read-Masked 'Throwaway token'
    $owner = Read-Masked 'Owner login email'
    if (!$bootstrap -or $owner -notmatch '^[^\s@]+@[^\s@]+$') { throw 'input' }

    Write-ReviewStep 'Verifying the throwaway token'
    $bootstrapId = (Invoke-CloudflareApi $bootstrap 'user/tokens/verify').id
    if (!$bootstrapId) { throw 'verify' }
    $minted = @()
    $stored = $false
    try {
        Write-ReviewStep 'Resolving permission groups'
        $groups = Invoke-CloudflareApi $bootstrap 'user/tokens/permission_groups'
        $account = 'com.cloudflare.api.account'
        $zone = 'com.cloudflare.api.account.zone'
        $definitions = [ordered]@{
            "$item-setup" = @(
                (Get-PermissionPolicy $groups $account "$account.$AccountId" @(
                    'Workers Scripts Write'
                    'Workers KV Storage Write'
                    'Access: Apps and Policies Write'
                    'Access: Organizations, Identity Providers, and Groups Write'
                )),
                (Get-PermissionPolicy $groups $zone "$zone.$ZoneId" @('Workers Routes Write', 'Zone Read'))
            )
            "$item-publish" = @(
                (Get-PermissionPolicy $groups $account "$account.$AccountId" @('Workers KV Storage Write'))
            )
        }
        $values = @{}
        foreach ($name in $definitions.Keys) {
            Write-ReviewStep "Minting $name"
            $token = Invoke-CloudflareApi $bootstrap 'user/tokens' 'Post' @{
                name = $name
                policies = @($definitions[$name])
            }
            if (!$token.id -or !$token.value) { throw 'mint' }
            $minted += @{ id = $token.id; name = $name }
            $values[$name] = $token.value
        }

        Write-ReviewStep 'Reading the Access team domain'
        $issuer = Get-ReviewIssuer $values["$item-setup"]

        Write-ReviewStep "Creating $vault/$item"
        $fields = [ordered]@{
            'setup-token' = $values["$item-setup"]
            'publish-token' = $values["$item-publish"]
            'account-id' = $AccountId
            'issuer' = $issuer
            'owner' = $owner
        }
        $template = @{
            title = $item
            category = 'SECURE_NOTE'
            fields = @($fields.Keys | ForEach-Object {
                @{ id = $_; label = $_; type = 'CONCEALED'; value = $fields[$_] }
            })
        }
        $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
        $template | ConvertTo-Json -Depth 5 -Compress | & op item create --vault $vault - *> $null
        if ($LASTEXITCODE) { throw 'op create' }
        $stored = $true
    } finally {
        if (!$stored) {
            foreach ($token in $minted) {
                try {
                    Invoke-CloudflareApi $bootstrap "user/tokens/$($token.id)" 'Delete' | Out-Null
                    Write-ReviewStep "Deleted $($token.name)"
                } catch {
                    Write-ReviewStep "Delete $($token.name) by hand in the dashboard"
                }
            }
        }
        try {
            Invoke-CloudflareApi $bootstrap "user/tokens/$bootstrapId" 'Delete' | Out-Null
            Write-ReviewStep 'Deleted the throwaway token'
        } catch {
            Write-ReviewStep 'Delete the throwaway token by hand in the dashboard'
            if ($stored) { throw 'throwaway' }
        }
    }
}

try {
    $logs = "$root/.tmp/owner-runs"
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    $log = "$logs/mint-tokens-$([guid]::NewGuid()).log"
    $step = 'Starting'
    Start-TokenMint
    Write-ReviewStep "Live=$($Live.IsPresent) done"
    Write-Output 'OK'
} catch {
    # Only the step name is recorded: exception text could carry request data.
    $failed = "FAILED (last step: $step)"
    if ($log) { Add-Content -LiteralPath $log -Value $failed -ErrorAction SilentlyContinue }
    Write-Host $failed
    Write-Output 'FAILED'
    exit 1
}
