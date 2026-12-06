import { createServer } from 'node:http'
import sirv from 'sirv'
import createUser from '../api/admin-create-user.ts'

const bodyLimit = 16 * 1024

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function serve(req, res, staticFiles) {
  const path = req.url?.split('?')[0]
  if (path !== '/api/admin-create-user') {
    if (path === '/api' || path?.startsWith('/api/')) {
      return send(res, 404, { error: 'Not found' })
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(res, 405, { error: 'Method not allowed' })
    }
    // News and event slugs may include dots such as "season.2026".
    if (/^\/(?:news|events)\/[^./][^/]*\/?$/i.test(path)) req.url = '/index.html'
    // These small build assets are served as complete files.
    delete req.headers.range
    return staticFiles(req, res)
  }

  let body
  if (req.method === 'POST' && req.headers.authorization) {
    const chunks = []
    let size = 0
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      if (size > bodyLimit) {
        req.resume()
        return send(res, 413, { error: 'Слишком большой запрос' })
      }
      chunks.push(chunk)
    }
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return send(res, 400, { error: 'Ожидается JSON-объект' })
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return send(res, 400, { error: 'Ожидается JSON-объект' })
    }
  }

  // The same handler verifies the session and admin role on both hosts.
  await createUser(
    { method: req.method, headers: req.headers, body },
    { status: (code) => ({ json: (payload) => send(res, code, payload) }) },
  )
}

export function createSiteServer(distDir) {
  const staticFiles = sirv(distDir, {
    single: true,
    etag: true,
    maxAge: 0,
    ignores: [/^\/assets(?:\/|$)/, /(?:^|\/)\./],
  })
  return createServer((req, res) => {
    serve(req, res, staticFiles).catch(() => {
      if (!res.headersSent && !res.destroyed) {
        send(res, 500, { error: 'Ошибка сервера' })
      }
    })
  })
}
