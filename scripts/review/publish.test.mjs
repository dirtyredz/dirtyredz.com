import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile, symlink } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { prepare, publish, run } from './publish.mjs'
import { invoke } from './test-shell.mjs'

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
  const { root } = await fixture(t)
  const path = join(root, 'A note.md')
  await writeFile(path, '\ufeff# Heading\n\n<script>alert()</script>\n\n![picture](one.png)')
  const item = await prepare({ project: 'demo', root: path, files: [{ path, size: 1 }] })
  assert.equal(item.files[0].name, 'A%20note.md')
  const html = item.files[0].body.toString()
  assert.match(html, /<h1>Heading/)
  assert.match(html, /&lt;script&gt;/)
  assert.match(html, /src="one.png"/)
})
