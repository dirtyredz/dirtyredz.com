import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPair, SignJWT } from 'jose'
import { handle } from './worker.js'
import { publish } from '../../scripts/review/publish.mjs'

const { privateKey, publicKey } = await generateKeyPair('RS256')
const env = {
  ISSUER: 'https://fixture.cloudflareaccess.com',
  AUDIENCE: 'fixture',
  OWNER: ['reader', 'invalid'].join('@'),
}
const claims = {
  iss: env.ISSUER,
  aud: [env.AUDIENCE],
  email: env.OWNER,
  exp: Math.floor(Date.now() / 1000) + 300,
}
const sign = (changes = {}, key = privateKey) =>
  new SignJWT({ ...claims, ...changes }).setProtectedHeader({ alg: 'RS256' }).sign(key)
const valid = await sign()
const request = (path, token = valid, method = 'GET') =>
  new Request(new URL(path, 'https://dirtyredz.com'), {
    method,
    headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {},
  })
const keys = () => publicKey

test('all denials precede storage, including direct asset and redirect requests', async () => {
  let reads = 0
  const config = {
    ...env,
    get REVIEWS() {
      reads++
      throw Error()
    },
  }
  const path = '/review/example/item/a.png'
  for (const token of [
    '',
    await sign({ email: 'someone' }),
    await sign({ iss: 'elsewhere' }),
    await sign({ aud: 'elsewhere' }),
    await sign({ exp: 1 }),
    await sign({ exp: undefined }),
    await sign({}, (await generateKeyPair('RS256')).privateKey),
  ]) {
    const res = await handle(request(path, token), config, keys)
    assert.equal(res.status, 403)
    assert.equal(res.headers.get('cache-control'), 'private, no-store')
  }
  for (const name of Object.keys(env)) {
    const missing = Object.create(config)
    missing[name] = ''
    assert.equal((await handle(request('/review'), missing, keys)).status, 403)
  }
  assert.equal(
    (
      await handle(request('/review/a/b'), config, () => {
        throw Error()
      })
    ).status,
    403,
  )
  for (const other of [
    'http://dirtyredz.com/review',
    'https://example.workers.dev/review',
    'https://example.pages.dev/review',
  ])
    assert.equal((await handle(request(other), config, keys)).status, 404)
  assert.equal((await handle(request(path, valid, 'POST'), config, keys)).status, 405)
  assert.equal(reads, 0)
})

test('routes catch query strings on /review and pass neighbouring paths to Pages', async () => {
  const { readFile } = await import('node:fs/promises')
  const config = JSON.parse(
    await readFile(new URL('../../review-worker/wrangler.jsonc', import.meta.url)),
  )
  // Cloudflare matches the whole URL, query included; only a trailing wildcard covers it.
  const routed = (url) =>
    config.routes.some(({ pattern }) =>
      url.slice('https://'.length).startsWith(pattern.slice(0, -1)),
    ) && config.routes.every(({ pattern }) => pattern.endsWith('*'))
  for (const host of ['dirtyredz.com', 'www.dirtyredz.com']) {
    const url = 'https://' + host + '/review?x=1'
    assert.ok(routed(url))
    assert.equal((await handle(request(url, ''), env, keys)).status, 403)
    for (const path of ['/reviews', '/review-notes?x']) {
      const passed = request('https://' + host + path, '')
      const fallback = new Response('pages')
      const res = await handle(passed, env, keys, (got) => {
        assert.equal(got, passed)
        return fallback
      })
      assert.equal(res, fallback)
    }
  }
})

test('published gallery, recent pagination, files and direct assets', async () => {
  const data = new Map()
  const id = 'example/20261225-gallery'
  await publish(
    {
      id,
      files: [
        { name: 'index.html', body: Buffer.from('gallery') },
        { name: 'nested/a%20b.png', body: Buffer.from([255, 0]) },
        { name: 'notes.md', body: Buffer.from('notes') },
      ],
    },
    async (path, options) => {
      if (!options) return [{ title: 'dirtyredz-review', id: 'fixture' }]
      if (path.includes('/values/')) {
        data.set(decodeURIComponent(path.split('/values/')[1].split('?')[0]), options.body)
        return
      }
      const entries = JSON.parse(options.body)
      for (const row of entries) data.set(row.key, Buffer.from(row.value, 'base64'))
      return { successful_key_count: entries.length, unsuccessful_keys: [] }
    },
  )
  const REVIEWS = {
    list: async ({ prefix, cursor }) =>
      cursor
        ? {
            keys: [
              { name: prefix + 'x/20250101-old' },
              ...Array.from(data.keys())
                .filter((k) => k.startsWith(prefix))
                .map((name) => ({ name })),
            ],
            list_complete: true,
          }
        : { keys: [], cursor: 'more', list_complete: false },
    get: async (key, type) =>
      data.has(key) ? (type === 'json' ? JSON.parse(data.get(key)) : data.get(key)) : null,
  }
  const read = (path, method) => handle(request(path, valid, method), { ...env, REVIEWS }, keys)
  const base = '/review/' + id
  const index = await (await read('https://www.dirtyredz.com/review')).text()
  assert.ok(index.includes(id) && index.indexOf(id) < index.indexOf('20250101'))
  assert.equal((await read(base)).headers.get('location'), base + '/')
  const gallery = await read(base + '/')
  assert.equal(await gallery.text(), 'gallery')
  assert.match(gallery.headers.get('content-security-policy'), /script-src 'none'/)
  assert.match(gallery.headers.get('x-robots-tag'), /noindex/)
  assert.equal(gallery.headers.get('x-content-type-options'), 'nosniff')
  assert.match(await (await read(base + '/?files')).text(), /notes.md/)
  assert.deepEqual(
    new Uint8Array(await (await read(base + '/nested/a%20b.png')).arrayBuffer()),
    new Uint8Array([255, 0]),
  )
  const head = await read(base + '/notes.md', 'HEAD')
  assert.match(head.headers.get('content-type'), /text\/html/)
  assert.equal(head.body, null)
  for (const path of ['a%2Fb.png', 'a%5Cb.png', '%zz.png', 'missing.png', 'a.mjs'])
    assert.equal((await read(base + '/' + path)).status, 404)
  data.clear()
  assert.equal((await read(base + '/')).status, 404)
  assert.equal((await read(base + '/notes.md')).status, 404)
})
