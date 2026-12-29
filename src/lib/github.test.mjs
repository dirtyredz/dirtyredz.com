// Run with `npm test` (node's built-in runner; no dependency). Mocks fetch, so no network.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchLiveItems, splitRepos, MAX_PAGES } from './github.js'

const repo = (id) => ({
  id,
  name: `repo-${id}`,
  html_url: `https://github.com/dirtyredz/repo-${id}`,
  created_at: '2020-01-01T00:00:00Z',
  pushed_at: `2024-01-${String(id).padStart(2, '0')}T00:00:00Z`,
  language: 'JavaScript',
  topics: [],
})

const page = (repos, next) => ({
  ok: true,
  status: 200,
  headers: {
    get: (h) =>
      h.toLowerCase() === 'link' && next ? `<${next}>; rel="next", <x>; rel="last"` : null,
  },
  json: async () => repos,
})

test('follows Link rel=next and merges both pages', async () => {
  const urls = []
  globalThis.fetch = async (url) => {
    urls.push(url)
    return url.includes('page=2')
      ? page([repo(3)])
      : page([repo(1), repo(2)], 'https://api.github.com/x?page=2')
  }
  const items = await fetchLiveItems()
  assert.equal(urls.length, 2)
  assert.deepEqual(items.map((i) => i.id).sort(), ['gh-1', 'gh-2', 'gh-3'])
})

test('a single page makes exactly one request', async () => {
  let n = 0
  globalThis.fetch = async () => (n++, page([repo(1)]))
  await fetchLiveItems()
  assert.equal(n, 1)
})

test('a Link chain that never ends stops at MAX_PAGES', async () => {
  let n = 0
  globalThis.fetch = async () => (n++, page([repo(n)], 'https://api.github.com/x?page=more'))
  await fetchLiveItems()
  assert.equal(n, MAX_PAGES)
})

test('a failing later page rejects', async () => {
  globalThis.fetch = async (url) =>
    url.includes('page=2')
      ? { ok: false, status: 403 }
      : page([repo(1)], 'https://api.github.com/x?page=2')
  await assert.rejects(fetchLiveItems(), /GitHub API 403/)
})

test('fetchRepos reads localStorage within the TTL and ignores it past the TTL', async () => {
  const { fetchRepos } = await import('./github.js')
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  }
  let calls = 0
  globalThis.fetch = async () => (calls++, page([repo(1)]))

  const first = await fetchRepos() // cold: fetches and writes
  assert.equal(calls, 1)
  const [key] = [...store.keys()]
  assert.equal(key, 'dr_gh_repos_v3')

  assert.deepEqual(await fetchRepos(), first) // warm: served from cache
  assert.equal(calls, 1)

  const entry = JSON.parse(store.get(key))
  store.set(key, JSON.stringify({ ...entry, t: Date.now() - 31 * 60 * 1000 })) // expired
  await fetchRepos()
  assert.equal(calls, 2)

  delete globalThis.localStorage // blocked/absent storage fails silently
  await fetchRepos()
  assert.equal(calls, 3)
})

test('splitRepos partitions items by category', () => {
  const b = { title: 'b', category: 'project' }
  const { mods, projects } = splitRepos([
    { title: 'a', category: 'mod' },
    b,
    { title: 'c', category: 'mod' },
  ])
  assert.deepEqual(
    mods.map((m) => m.title),
    ['a', 'c'],
  )
  assert.deepEqual(projects, [b])
})

test('computer-use stays in projects despite its C# language', async () => {
  globalThis.fetch = async () => page([{ ...repo(1), name: 'computer-use', language: 'C#' }])
  const { projects, mods } = splitRepos(await fetchLiveItems())
  assert.equal(mods.length, 0)
  assert.equal(projects[0].title, 'computer-use')
})

test('public manual projects link to their repositories and private ones keep code private', async () => {
  const { manualEntries } = await import('../data/manual.js')
  const publicTitles = ['MoonlightTogether', 'Orange_Notification_Killer']
  assert.deepEqual(
    manualEntries.filter((item) => !item.private).map((item) => item.title),
    publicTitles,
  )
  for (const item of manualEntries) {
    if (item.private) assert.deepEqual(item.links, [])
    else assert.equal(item.links[0].href, 'https://github.com/dirtyredz/' + item.title)
    if (item.title === 'Agentic-Harness')
      assert.equal(item.caseStudy, '/case-studies/agentic-harness')
    else assert.ok(item.writeup.problem && item.writeup.choice && item.writeup.status)
  }
})
