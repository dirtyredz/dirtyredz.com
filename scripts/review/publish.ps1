<#
.SYNOPSIS
Prepare a static review from one file or folder. Only -Live writes to KV.
#>
param([string]$Project, [string]$Path, [switch]$DryRun, [switch]$Live)
$ErrorActionPreference = 'Stop'
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)

function Get-ReviewFiles($Item) {
    if ($Item.Attributes -band ([IO.FileAttributes]::Hidden -bor [IO.FileAttributes]::ReparsePoint) -or $Item.Name.StartsWith('.')) {
        return @{ skipped = $true }
    }
    if ($Item.PSIsContainer) {
        foreach ($child in Get-ChildItem -LiteralPath $Item.FullName -Force) {
            Get-ReviewFiles $child
        }
    } else {
        return @{ path = $Item.FullName; size = $Item.Length }
    }
}

try {
    if (($DryRun -and $Live) -or !$Project -or !$Path) { throw 'arguments' }
    $root = Get-Item -LiteralPath $Path -Force
    if ($root.PSProvider.Name -ne 'FileSystem') { throw 'source' }
    for ($parent = $root.PSParentPath; $parent; $parent = $ancestor.PSParentPath) {
        $ancestor = Get-Item -LiteralPath $parent -Force
        if ($ancestor.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'link' }
    }
    $inputData = @{
        project = $Project
        live = $Live.IsPresent
        root = $root.FullName
        files = @(Get-ReviewFiles $root)
    }
    $inputData | ConvertTo-Json -Depth 4 -Compress | & node (Join-Path $PSScriptRoot 'publish.mjs')
    exit $LASTEXITCODE
} catch {
    $logs = "$PSScriptRoot/../../.tmp/owner-runs"
    New-Item -ItemType Directory -Force -Path $logs -ErrorAction SilentlyContinue | Out-Null
    'FAILED' | Set-Content -LiteralPath "$logs/publish-$([DateTime]::UtcNow.Ticks).log" -ErrorAction SilentlyContinue
    Write-Output 'FAILED'
    exit 1
}
