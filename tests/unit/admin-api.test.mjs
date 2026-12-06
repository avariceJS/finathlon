import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createSiteServer } from '../../server/admin-api.mjs'

async function listen(t, server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  return 'http://127.0.0.1:' + server.address().port
}

async function site(t) {
  const dist = await mkdtemp(join(tmpdir(), 'finathlon-static-'))
  t.after(() => rm(dist, { recursive: true, force: true }))
  await mkdir(join(dist, 'assets'))
  await writeFile(join(dist, 'index.html'), '<title>Fixture</title>')
  await writeFile(join(dist, 'assets', 'site.js'), 'export default 1')
  return listen(t, createSiteServer(dist))
}

test('serves build assets and SPA pages with separate API and file errors', async (t) => {
  const base = await site(t)
  for (const path of ['/', '/documents', '/news/season.2026', '/events/round.1?lang=ru', '/account/personal?tab=profile']) {
    const page = await fetch(base + path)
    assert.equal(page.status, 200)
    assert.match(page.headers.get('content-type'), /text\/html/)
    assert.equal(await page.text(), '<title>Fixture</title>')
  }
  const asset = await fetch(base + '/assets/site.js')
  assert.match(asset.headers.get('content-type'), /javascript/)
  assert.equal(await asset.text(), 'export default 1')
  for (const path of [
    '/assets/missing.js',
    '/assets/missing',
    '/api',
    '/api/unknown',
    '/.env',
    '/package.json',
  ]) {
    assert.equal((await fetch(base + path)).status, 404, path)
  }
  assert.equal(
    (await fetch(base + '/documents', { method: 'POST' })).status,
    405,
  )
})

test('standalone admin route handles HTTP, preserves auth and forwards creation only for an admin', async (t) => {
  const calls = []
  const upstream = await listen(
    t,
    createServer(async (req, res) => {
      const { pathname } = new URL(req.url, 'http://localhost')
      const bearer = req.headers.authorization
      calls.push({ pathname, bearer })
      res.setHeader('content-type', 'application/json')
      if (pathname === '/auth/v1/user') {
        res.end(JSON.stringify({ id: 'test-user' }))
      } else if (pathname === '/rest/v1/profiles') {
        res.end(
          JSON.stringify({
            role: bearer === 'Bearer admin-session' ? 'admin' : 'user',
          }),
        )
      } else if (pathname === '/auth/v1/admin/users' && req.method === 'POST') {
        res.end(JSON.stringify({ id: 'created-user' }))
      } else {
        res.writeHead(404).end('{}')
      }
    }),
  )
  const env = {
    VITE_SUPABASE_URL: upstream,
    VITE_SUPABASE_KEY: 'public-test-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-test-key',
  }
  for (const [key, value] of Object.entries(env)) {
    const original = process.env[key]
    process.env[key] = value
    t.after(() => {
      if (original === undefined) delete process.env[key]
      else process.env[key] = original
    })
  }
  const base = await site(t)
  const endpoint = base + '/api/admin-create-user'
  const post = (body, token) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token && { authorization: 'Bearer ' + token }),
      },
      body,
    })
  assert.equal((await fetch(endpoint)).status, 405)
  assert.equal((await post('{}')).status, 401)
  assert.equal((await post('{', 'admin-session')).status, 400)
  assert.equal((await post('null', 'admin-session')).status, 400)
  assert.equal(
    (await post('x'.repeat(16 * 1024 + 1), 'admin-session')).status,
    413,
  )
  assert.deepEqual(calls, [])
  const valid = JSON.stringify({
    email: 'fixture@example.com',
    password: 'not-a-real-password',
  })
  assert.equal((await post(valid, 'user-session')).status, 403)
  const success = await post(valid, 'admin-session')
  assert.equal(success.status, 200)
  assert.deepEqual(await success.json(), { userId: 'created-user' })
  assert.deepEqual(
    calls.filter(({ pathname }) => pathname === '/auth/v1/admin/users'),
    [{ pathname: '/auth/v1/admin/users', bearer: 'Bearer service-test-key' }],
  )
})
