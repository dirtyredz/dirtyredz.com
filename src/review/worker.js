import { createRemoteJWKSet, jwtVerify } from 'jose'
import { fileKey, itemKey, mime, segment } from './keys.js'

let issuerKeys
function signingKeys(issuer) {
  if (issuerKeys?.issuer !== issuer) {
    issuerKeys = { issuer, keys: createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs')) }
  }
  return issuerKeys.keys
}

async function authorized(request, env, keys) {
  const { ISSUER: issuer, AUDIENCE: audience, OWNER: owner } = env
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  if (
    !token ||
    !owner ||
    !audience ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)
  )
    return false
  try {
    const { payload } = await jwtVerify(token, keys(issuer), {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'email'],
    })
    return typeof payload.email === 'string' && payload.email.toLowerCase() === owner.toLowerCase()
  } catch {
    return false
  }
}

const security = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; sandbox allow-same-origin",
}
const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function page(title, links) {
  return `<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
  <style>body{font:1rem/1.6 system-ui;max-width:48rem;margin:2rem auto;padding:0 1rem;overflow-wrap:anywhere}a{display:inline-block;padding:.7rem 0}li{border-top:1px solid #ddd;list-style:none}ul{padding:0}</style>
  <h1>${title}</h1><ul>${links.map((link) => '<li>' + link + '</li>').join('')}</ul>`
}

async function recent(kv) {
  const ids = []
  let cursor
  do {
    const result = await kv.list({ prefix: itemKey(''), cursor })
    for (const key of result.keys) ids.push(key.name.slice(itemKey('').length))
    cursor = result.list_complete ? undefined : result.cursor
  } while (cursor)
  return page(
    'Recent reviews',
    ids
      .sort((a, b) => b.split('/')[1].localeCompare(a.split('/')[1]))
      .slice(0, 50)
      .map((id) => {
        const url = '/review/' + escape(id) + '/'
        return `<a href="${url}">${escape(id)}</a> · <a href="${url}?files">Files</a>`
      }),
  )
}

export async function handle(request, env, keys = signingKeys) {
  const url = new URL(request.url)
  function respond(status, body = null, headers = {}) {
    return new Response(request.method === 'HEAD' ? null : body, {
      status,
      headers: { ...security, ...headers },
    })
  }
  if (
    url.protocol !== 'https:' ||
    !['dirtyredz.com', 'www.dirtyredz.com'].includes(url.host) ||
    !/^\/review(?:\/|$)/.test(url.pathname)
  )
    return respond(404)
  if (!['GET', 'HEAD'].includes(request.method)) return respond(405, null, { Allow: 'GET, HEAD' })
  if (!(await authorized(request, env, keys))) return respond(403)
  const html = (body) => respond(200, body, { 'Content-Type': mime('index.html') })
  const kv = env.REVIEWS
  try {
    if (['/review', '/review/'].includes(url.pathname)) return html(await recent(kv))
    const parts = url.pathname.slice(8).split('/')
    const trailing = parts.at(-1) === ''
    if (trailing) parts.pop()
    let path
    try {
      path = parts.map((part) => segment(decodeURIComponent(part)))
    } catch {
      return respond(404)
    }
    if (path.length < 2) return respond(404)
    const id = path.slice(0, 2).join('/')
    let file = path.slice(2).join('/')
    if (!file) {
      if (!trailing) return respond(308, null, { Location: url.pathname + '/' + url.search })
      const item = await kv.get(itemKey(id), 'json')
      if (!item) return respond(404)
      if (!item.entry || url.searchParams.has('files'))
        return html(
          page(
            'Review files',
            item.files.map(
              (name) => `<a href="./${escape(name)}">${escape(decodeURIComponent(name))}</a>`,
            ),
          ),
        )
      if (item.entry !== 'index.html') return respond(302, null, { Location: './' + item.entry })
      file = item.entry
    } else if (trailing) return respond(404)
    const type = mime(file)
    if (!type) return respond(404)
    const body = await kv.get(fileKey(id, file), 'stream')
    return body === null ? respond(404) : respond(200, body, { 'Content-Type': type })
  } catch {
    return respond(503)
  }
}

export default { fetch: (request, env) => handle(request, env) }
