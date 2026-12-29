import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { invoke } from './test-shell.mjs'

await mkdir('.tmp', { recursive: true })

// Fakes for Cloudflare and wrangler: no network, nothing real is called.
const setupFake = `
 $env:CLOUDFLARE_ACCOUNT_ID='fixture'
 $env:CLOUDFLARE_API_TOKEN='fixture'
 $env:REVIEW_ISSUER='https://fixture.cloudflareaccess.com'
 $env:REVIEW_OWNER='reader' + [char]64 + 'invalid'
 $env:WRANGLER_LOG_SANITIZE='false'
 $global:puts=@{}
 $global:events=[Collections.Generic.List[string]]::new()
 function Test-Path { return $true }
 function Invoke-RestMethod($Uri,$Body,$Method) {
   $path=($Uri -split 'fixture/')[1].Split('?')[0]
   $events.Add($path)
   if($Method -eq 'Put'){
     $sent=[Text.Encoding]::UTF8.GetString($Body)|ConvertFrom-Json
     $events.Add('PUT ' + $path)
     $global:puts[$path]=$sent
     $stored=$sent|ConvertTo-Json -Depth 12|ConvertFrom-Json
     # Like the real API, anything the body leaves out is lost.
     if($path -eq 'access/apps/app'){
       $stored | Add-Member id app
       $stored | Add-Member aud $global:app.aud
       $stored.policies=$global:app.policies
       $global:app=$stored
     } elseif($path -eq 'access/apps/app/policies/owner') {
       $stored | Add-Member id owner
       $global:app.policies=@($stored)
     } else { throw 'unexpected request' }
     return @{success=$true;result=$stored}
   }
   $result=switch ($path) {
     'access/apps' {
       if($Body){
         $global:app=[Text.Encoding]::UTF8.GetString($Body)|ConvertFrom-Json
         $app | Add-Member id app
         $app | Add-Member aud target
         $app.policies[0] | Add-Member id owner
       }
       $global:app
     }
     'access/apps/app' { $global:app }
     'access/apps/app/policies' { $global:app.policies }
     'access/identity_providers' {
       if($Body){$global:otp=@{type='onetimepin';id='otp'}}
       $global:otp
     }
     'storage/kv/namespaces' {
       if($Body){
         $title=([Text.Encoding]::UTF8.GetString($Body)|ConvertFrom-Json).title
         if($title -ne 'dirtyredz-review'){throw 'title'}
         $global:space=@{title=$title;id='fixture'}
       }
       $global:space
     }
     default { throw 'unexpected request' }
   }
   @{success=$true;result=$result}
 }
 function node {
   $events.Add($args[1])
   # Stands in for wrangler, which logs its input unless sanitizing is on.
   $global:wranglerLog += if ($env:WRANGLER_LOG_SANITIZE -eq 'true') { 'redacted' } else { @($input) }
   $config=Get-Content -Raw -LiteralPath $args[-1]|ConvertFrom-Json
   if ($config.workers_dev -or $config.preview_urls -or $config.routes.Count -ne 2 -or $config.kv_namespaces[0].id -ne 'fixture'){throw 'config'}
   if ($args[1] -eq 'secret'){
     $settings=$input|ConvertFrom-Json
     if($settings.OWNER -ne $env:REVIEW_OWNER -or $settings.AUDIENCE -ne 'target'){throw 'secrets'}
   }
   $global:LASTEXITCODE=0
 }
 $global:wranglerLog=''
`

test('setup creates or reuses exact owner policy before secrets and deploy, stops on conflict', () => {
  const fake = `${setupFake} & ../scripts/review/setup.ps1 -Live
 $events -join ','
 if ($global:wranglerLog.Contains($env:REVIEW_OWNER) -or $env:WRANGLER_LOG_SANITIZE -ne 'false') { throw 'sanitize' }
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 $events.Clear()
 $app.policies[0].include[0].email.email='other'
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 $app.policies[0].include[0].email.email=$env:REVIEW_OWNER
 $app | Add-Member assertion_alg 'ML-DSA-44'
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 $app.assertion_alg='RS256'
 $app.destinations[0] | Add-Member overrides @(@{behavior='public';path_pattern='/review/*'})
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 `
  const result = invoke('-Command', fake)
  const lines = result.stdout.trim().split(/\r?\n/)
  assert.equal(result.stderr, '', result.stdout + result.stderr)
  assert.deepEqual(
    lines.filter((_, i) => i % 2 === 0),
    ['OK', 'OK', 'FAILED', 'FAILED', 'FAILED'],
    result.stdout,
  )
  assert.match(
    lines[1],
    /identity_providers,access\/identity_providers,access\/apps,access\/apps\/app,access\/apps\/app\/policies,storage\/kv\/namespaces,storage\/kv\/namespaces,secret,deploy$/,
  )
  assert.match(
    lines[3],
    /^access\/apps,access\/identity_providers,access\/apps\/app,access\/apps\/app\/policies,storage\/kv\/namespaces,secret,deploy$/,
  )
  for (const i of [5, 7, 9]) assert.doesNotMatch(lines[i], /storage|secret|deploy/)
})

test('setup lengthens an existing 24h session without touching identities, then stops writing', () => {
  const fake = `${setupFake}
 & ../scripts/review/setup.ps1 -Live
 $app.session_duration='24h'
 $app.policies[0] | Add-Member session_duration '24h'
 $app | Add-Member http_only_cookie_attribute $true
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 'PUTS ' + ($puts | ConvertTo-Json -Depth 12 -Compress)
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 `
  const result = invoke('-Command', fake)
  assert.equal(result.stderr, '', result.stdout)
  assert.deepEqual(result.stdout.match(/^(OK|FAILED)/gm), ['OK', 'OK', 'OK'], result.stdout)
  const lines = result.stdout.trim().split(/\r?\n/)
  assert.match(lines[2], /PUT access\/apps\/app,.*PUT access\/apps\/app\/policies\/owner,/)
  assert.doesNotMatch(lines.at(-1), /PUT/)
  const puts = JSON.parse(/^PUTS (.*)$/m.exec(result.stdout)[1])
  const app = puts['access/apps/app']
  assert.equal(app.session_duration, '720h')
  assert.equal(app.domain, 'dirtyredz.com/review')
  assert.deepEqual(
    app.destinations.map((d) => d.uri),
    ['dirtyredz.com/review', 'www.dirtyredz.com/review'],
  )
  assert.deepEqual(app.allowed_idps, ['otp'])
  assert.equal(app.app_launcher_visible, false)
  assert.equal(app.http_only_cookie_attribute, true)
  assert.deepEqual(app.policies, [{ id: 'owner', precedence: 1 }])
  assert.ok(!('aud' in app) && !('id' in app))
  const policy = puts['access/apps/app/policies/owner']
  assert.equal(policy.session_duration, '720h')
  assert.equal(policy.decision, 'allow')
  assert.deepEqual(policy.include, [{ email: { email: ['reader', 'invalid'].join('@') } }])
})

// Fakes for Cloudflare, the vault CLI and the prompts: no network, nothing real is called.
const mintFake = `
 $global:calls=[Collections.Generic.List[string]]::new()
 $global:template=''
 $global:failCreate=$false
 $global:existing='[]'
 function Read-Host($Prompt,[switch]$AsSecureString) {
   $value=if($Prompt -match 'email'){'reader' + [char]64 + 'invalid'}else{'bootstrap-value'}
   # A real console transcript records plain input, never masked input.
   if(!$AsSecureString){Write-Host $value; return $value}
   ConvertTo-SecureString $value -AsPlainText -Force
 }
 function op {
   $calls.Add('vault ' + $args[1])
   $global:LASTEXITCODE=0
   if($args[1] -eq 'list'){return $global:existing}
   $global:template=@($input) -join ''
   if($args -match 'token-value'){throw 'secret on command line'}
   if($global:failCreate){$global:LASTEXITCODE=1}
 }
 function Invoke-RestMethod($Uri,$Method,$Body,$Headers) {
   $path=($Uri -split 'client/v4/')[1]
   $calls.Add("$Method $path")
   $result=switch -Regex ($path) {
     'verify$' { @{id='bootstrap'} }
     'permission_groups$' {
       foreach($n in 'Workers Scripts Write','Workers KV Storage Write','Access: Apps and Policies Write','Access: Organizations, Identity Providers, and Groups Write'){
         @{id=$n;name=$n;scopes=@('com.cloudflare.api.account')}
       }
       foreach($n in 'Workers Routes Write','Zone Read','Access: Apps and Policies Write'){
         @{id="zone $n";name=$n;scopes=@('com.cloudflare.api.account.zone')}
       }
     }
     'organizations$' { @{auth_domain='fixture.cloudflareaccess.com'} }
     '^user/tokens$' {
       $name=([Text.Encoding]::UTF8.GetString($Body)|ConvertFrom-Json).name
       @{id="id-$name";value="token-value-$name"}
     }
     '^user/tokens/.' { @{} }
     default { throw 'unexpected request' }
   }
   @{success=$true;result=$result}
 }
 $script='../scripts/review/mint-tokens.ps1'
 $account='a'*32
 $zone='b'*32
`

function mint(scenario) {
  const result = invoke('-Command', mintFake + scenario)
  assert.equal(result.stderr, '', result.stdout)
  return result.stdout
}

test('token mint stores both tokens, then deletes only the throwaway', () => {
  const out = mint(`
 $transcript=Join-Path $PWD ('transcript-' + [guid]::NewGuid() + '.txt')
 Start-Transcript -LiteralPath $transcript | Out-Null
 & $script -AccountId $account -ZoneId $zone -Live
 Stop-Transcript | Out-Null
 $text=Get-Content -Raw -LiteralPath $transcript
 Remove-Item -LiteralPath $transcript
 'RECORDED ' + ($text.Contains('Deleted the throwaway token') -and !$text.Contains('reader' + [char]64 + 'invalid'))
 'CALLS ' + ($calls -join ';')
 'TEMPLATE ' + $global:template
`)
  assert.match(out, /^OK\s*$/m)
  assert.match(out, /^RECORDED True\s*$/m)
  const calls = /^CALLS (.*)$/m.exec(out)[1].trim().split(';')
  assert.equal(calls[0], 'vault list')
  assert.deepEqual(
    calls.filter((c) => c.startsWith('Delete')),
    ['Delete user/tokens/bootstrap'],
  )
  const template = JSON.parse(/^TEMPLATE (.*)$/m.exec(out)[1])
  assert.deepEqual(Object.fromEntries(template.fields.map((f) => [f.label, f.value])), {
    'setup-token': 'token-value-dirtyredz-review-setup',
    'publish-token': 'token-value-dirtyredz-review-publish',
    'account-id': 'a'.repeat(32),
    issuer: 'https://fixture.cloudflareaccess.com',
    owner: ['reader', 'invalid'].join('@'),
  })
  assert.ok(template.fields.every((f) => f.type === 'CONCEALED'))
  assert.doesNotMatch(out.split('TEMPLATE ')[0], /token-value|bootstrap-value|reader/)
})

test('token mint stops on an existing item and cleans up when storing fails', () => {
  const out = mint(`
 $global:existing='[{"title":"dirtyredz-review"}]'
 & $script -AccountId $account -ZoneId $zone -Live
 'CALLS ' + ($calls -join ';')
 $calls.Clear()
 $global:existing='[]'
 $global:failCreate=$true
 & $script -AccountId $account -ZoneId $zone -Live
 'CALLS ' + ($calls -join ';')
 $calls.Clear()
 & $script
 'CALLS ' + ($calls -join ';')
`)
  const [exists, failed, dry] = [...out.matchAll(/^CALLS (.*)$/gm)].map((m) => m[1].trim())
  assert.equal(exists, 'vault list')
  assert.deepEqual(
    failed.split(';').filter((c) => c.startsWith('Delete')),
    ['setup', 'publish']
      .map((n) => 'Delete user/tokens/id-dirtyredz-review-' + n)
      .concat('Delete user/tokens/bootstrap'),
  )
  assert.equal(dry, '')
  assert.deepEqual(
    out.match(/^(OK|FAILED)\s*$/gm).map((s) => s.trim()),
    ['FAILED', 'FAILED', 'OK'],
  )
})
