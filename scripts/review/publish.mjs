import { readFile, mkdir, writeFile, lstat } from 'node:fs/promises'
import { basename, relative, parse, sep, isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fileKey, itemKey, mime, segment, ttl } from '../../src/review/keys.js'
import namespace from './namespace.json' with { type: 'json' }

export async function prepare({ project, root, files }, date = new Date()) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(project)) throw Error('project')
  const stamp = date.toISOString().replace(/[-:.]/g, '')
  const single = (await lstat(root)).isFile()
  const slug =
    (single ? parse(root).name : basename(root))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'review'
  const result = {
    id: project + '/' + stamp + '-' + slug,
    files: [],
    bytes: 0,
    total: 0,
    excluded: 0,
  }
  const seen = new Set()
  let markdown
  for (const entry of files) {
    result.total += entry.size || 0
    if (entry.skipped || !mime(entry.path)) {
      result.excluded++
      continue
    }
    const local = relative(root, entry.path)
    if (isAbsolute(local) || local.startsWith('..') || !(await lstat(entry.path)).isFile())
      throw Error('path')
    const name = (local || basename(root)).split(sep).map(segment).join('/')
    if (seen.has(name)) throw Error('collision')
    seen.add(name)
    let body = await readFile(entry.path)
    result.bytes += body.length
    if (/\.md$/i.test(name)) {
      markdown ??= new (await import('markdown-it')).default({ html: false })
      body = Buffer.from(
        '<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{max-width:48rem;margin:auto;padding:1rem;font:1rem/1.6 system-ui;overflow-wrap:anywhere}img{max-width:100%}pre{overflow:auto}</style>' +
          markdown.render(new TextDecoder().decode(body)), // TextDecoder drops a BOM
      )
    }
    result.files.push({ name, body })
  }
  if (!result.files.length) throw Error('empty')
  return result
}

export async function publish({ id, files }, api) {
  const matches = (await api('/storage/kv/namespaces?per_page=1000')).filter(
    (n) => n.title === namespace.title,
  )
  if (matches.length !== 1 || !matches[0].id) throw Error('namespace')
  const endpoint = '/storage/kv/namespaces/' + matches[0].id
  const rows = files.map(({ name, body }) => ({
    key: fileKey(id, name),
    value: body.toString('base64'),
    base64: true,
    expiration_ttl: ttl,
  }))
  const result = await api(endpoint + '/bulk', { method: 'PUT', body: JSON.stringify(rows) })
  if (result.successful_key_count !== rows.length || result.unsuccessful_keys?.length)
    throw Error('incomplete')
  const names = files.map((f) => f.name)
  const entry = names.includes('index.html') ? 'index.html' : names.length === 1 ? names[0] : null
  await api(endpoint + '/values/' + encodeURIComponent(itemKey(id)) + '?expiration_ttl=' + ttl, {
    method: 'PUT',
    body: JSON.stringify({ entry, files: names }),
  })
}

async function cloudflare(path, options) {
  const { CLOUDFLARE_ACCOUNT_ID: account, REVIEW_PUBLISH_TOKEN: token } = process.env
  if (!account || !token) throw Error('settings')
  const response = await fetch(
    'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(account) + path,
    {
      ...options,
      redirect: 'error',
      signal: AbortSignal.timeout(60000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    },
  )
  const data = await response.json()
  if (!response.ok || data.success !== true || data.result_info?.total_pages > 1) throw Error('API')
  return data.result
}

export async function run(input, api = cloudflare, report = console.log) {
  const item = await prepare(input)
  report(
    input.live ? 'Live' : 'Dry run',
    'eligible',
    item.files.length,
    'excluded',
    item.excluded,
    'source bytes',
    item.total,
    'eligible bytes',
    item.bytes,
  )
  if (input.live) await publish(item, api)
  console.log('https://dirtyredz.com/review/' + item.id + '/')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const logs = new URL('../../.tmp/owner-runs/', import.meta.url)
  const stamp = Date.now()
  let summary = ''
  try {
    await mkdir(logs, { recursive: true })
    let source = ''
    process.stdin.setEncoding('utf8')
    for await (const chunk of process.stdin) source += chunk
    const input = JSON.parse(source)
    await run(input, cloudflare, (...fields) => {
      summary = fields.join(' ') + '\n'
      console.log(...fields)
    })
    await writeFile(new URL('publish-' + stamp + '.log', logs), summary + 'OK\n')
    console.log('OK')
  } catch {
    await writeFile(new URL('publish-' + stamp + '.log', logs), summary + 'FAILED\n').catch(
      () => {},
    )
    process.exitCode = 1
    console.log('FAILED')
  }
}
