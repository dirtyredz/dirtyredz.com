import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile, symlink } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { prepare, publish, run } from './publish.mjs'

const shell = process.platform === 'win32' ? 'powershell' : 'pwsh'
const childEnv = Object.fromEntries(
  [
    'PATH',
    'PATHEXT',
    'SystemDrive',
    'ProgramData',
    'ALLUSERSPROFILE',
    'WINDIR',
    'ComSpec',
    'LOCALAPPDATA',
    'APPDATA',
    'SystemRoot',
    'TEMP',
    'TMP',
    'HOME',
    'USERPROFILE',
  ].map((k) => [k, process.env[k]]),
)
function invoke(...args) {
  return spawnSync(shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], {
    encoding: 'utf8',
    cwd: resolve('.tmp'),
    env: childEnv,
  })
}

async function fixture(t) {
  await mkdir('.tmp', { recursive: true })
  const root = await mkdtemp(resolve('.tmp', 'fixture-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'one.png')
  await writeFile(path, Buffer.from([255, 0, 42]))
  return { project: 'demo', root, files: [{ path, size: 3 }] }
}

test('PowerShell inventory skips hidden files, generators and links, fails without leaking paths', async (t) => {
  const { root } = await fixture(t)
  await writeFile(join(root, '.hidden.html'), 'hidden')
  await writeFile(join(root, 'tool.mjs'), 'throw Error()')
  await symlink(root, join(root, 'loop'), 'junction')
  const script = resolve('scripts/review/publish.ps1')
  const args = ['-File', script, '-Project', 'example', '-Path', root]
  const dry = invoke(...args)
  assert.equal(dry.status, 0, dry.stderr + dry.stdout)
  assert.match(dry.stdout, /eligible 1 excluded 3/)
  assert.match(dry.stdout, /OK\s*$/)
  const fail = invoke(...args, '-DryRun', '-Live')
  assert.equal(fail.status, 1)
  assert.equal(fail.stdout.trim(), 'FAILED')
  assert.equal(fail.stderr, '')
})

test('default is offline, live sends bytes and item last with 60 day TTL', async (t) => {
  const input = await fixture(t)
  const writes = []
  const api = async (path, options) => {
    if (!options) return [{ title: 'dirtyredz-review', id: 'fake' }]
    assert.equal(options.method, 'PUT')
    if (writes.length) {
      assert.match(
        path,
        /^\/storage\/kv\/namespaces\/fake\/values\/items%2Fdemo%2F.*\?expiration_ttl=5184000$/,
      )
      writes.push(JSON.parse(options.body))
      return
    }
    assert.equal(path, '/storage/kv/namespaces/fake/bulk')
    const [row] = JSON.parse(options.body)
    assert.equal(row.expiration_ttl, 5184000)
    writes.push(row)
    return { successful_key_count: 1, unsuccessful_keys: [] }
  }
  await run(input, () => assert.fail('network'))
  await run({ ...input, live: true }, api)
  assert.equal(writes.length, 2)
  assert.match(writes[0].key, /^files\/demo\/\d{8}T\d{9}Z-/)
  assert.deepEqual(Buffer.from(writes[0].value, 'base64'), Buffer.from([255, 0, 42]))
  assert.equal(writes[1].entry, 'one.png')
  for (const result of [
    { successful_key_count: 0 },
    { successful_key_count: 1, unsuccessful_keys: ['bad'] },
  ]) {
    let count = 0
    await assert.rejects(
      publish(await prepare(input), async (...args) =>
        args[1] ? (count++, result) : api(...args),
      ),
      /incomplete/,
    )
    assert.equal(count, 1)
  }
  await assert.rejects(prepare({ ...input, project: '../escape' }))
  await assert.rejects(prepare({ ...input, files: input.files.concat(input.files) }))
})

test('Markdown keeps escaped HTML and relative image paths', async (t) => {
  try {
    import.meta.resolve('markdown-it')
  } catch {
    return t.skip('install scripts/review tools for Markdown')
  }
  const { root } = await fixture(t)
  const path = join(root, 'A note.md')
  await writeFile(path, '# Heading\n\n<script>alert()</script>\n\n![picture](one.png)')
  const item = await prepare({ project: 'demo', root: path, files: [{ path, size: 1 }] })
  assert.equal(item.files[0].name, 'A%20note.md')
  const html = item.files[0].body.toString()
  assert.match(html, /<h1>Heading/)
  assert.match(html, /&lt;script&gt;/)
  assert.match(html, /src="one.png"/)
})

test('setup creates or reuses exact owner policy before secrets and deploy, stops on conflict', () => {
  const fake = `
 $env:CLOUDFLARE_ACCOUNT_ID='fixture'
 $env:CLOUDFLARE_API_TOKEN='fixture'
 $env:REVIEW_ISSUER='https://fixture.cloudflareaccess.com'
 $env:REVIEW_OWNER='reader' + [char]64 + 'invalid'
 $global:events=[Collections.Generic.List[string]]::new()
 function Test-Path { return $true }
 function Invoke-RestMethod($Uri,$Body) {
   $path=($Uri -split 'fixture/')[1].Split('?')[0]
   $events.Add($path)
   $result=switch ($path) {
     'access/apps' {
       if($Body){
         $global:app=[Text.Encoding]::UTF8.GetString($Body)|ConvertFrom-Json
         $app | Add-Member id app
         $app | Add-Member aud target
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
       if($Body){$global:space=@{title='dirtyredz-review';id='fixture'}}
       $global:space
     }
     default { throw 'unexpected request' }
   }
   @{success=$true;result=$result}
 }
 function node {
   $events.Add($args[1])
   $config=Get-Content -Raw -LiteralPath $args[-1]|ConvertFrom-Json
   if ($config.workers_dev -or $config.preview_urls -or $config.routes.Count -ne 4 -or $config.kv_namespaces[0].id -ne 'fixture'){throw 'config'}
   if ($args[1] -eq 'secret'){
     $settings=$input|ConvertFrom-Json
     if($settings.OWNER -ne $env:REVIEW_OWNER -or $settings.AUDIENCE -ne 'target'){throw 'secrets'}
   }
   $global:LASTEXITCODE=0
 }
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 $events.Clear()
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 $events.Clear()
 $app.policies[0].include[0].email.email='other'
 & ../scripts/review/setup.ps1 -Live
 $events -join ','
 `
  const result = invoke('-Command', fake)
  const lines = result.stdout.trim().split(/\r?\n/)
  assert.equal(result.stderr, '', result.stdout + result.stderr)
  assert.deepEqual(
    lines.filter((_, i) => i % 2 === 0),
    ['OK', 'OK', 'FAILED'],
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
  assert.doesNotMatch(lines[5], /storage|secret|deploy/)
})
