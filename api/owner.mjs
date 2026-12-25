import handle from '../lib/auth.mjs'
import { isIP } from 'node:net'

const routes = new Map([
  ['home', '/owner-admin'],
  ['login', '/owner-admin/login'],
  ['logout', '/owner-admin/logout'],
  ['session', '/owner-admin/session'],
  ['sample', '/owner-admin/sample.js']
])

// Vercel may expose the original path or the rewritten function URL.
// Both go through the same allowlist and authentication as Netlify.
export default async function owner(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const host = req.headers.host
  if (!host || !/^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) return res.writeHead(400).end()
  const path = req.url.split('?')[0]
  const target = path === '/api/owner'
    ? routes.get(new URL(req.url, 'https://' + host).searchParams.get('view'))
    : path
  if (!target || (target !== '/owner-admin/' && ![...routes.values()].includes(target))) {
    return res.writeHead(404).end()
  }
  const headers = new Headers()
  for (const name of ['origin', 'content-type', 'cookie', 'content-length']) {
    if (typeof req.headers[name] === 'string') headers.set(name, req.headers[name])
  }
  let body
  if (req.method === 'POST') {
    if (Number(headers.get('content-length')) > 1024) return res.writeHead(413).end()
    try {
      const parsed = req.body
      if (parsed !== undefined) {
        body = typeof parsed === 'string' || Buffer.isBuffer(parsed) ? parsed : JSON.stringify(parsed)
      } else {
        const chunks = []
        let size = 0
        for await (const chunk of req) {
          size += Buffer.byteLength(chunk)
          if (size > 1024) return res.writeHead(413).end()
          chunks.push(Buffer.from(chunk))
        }
        body = Buffer.concat(chunks)
      }
      if (Buffer.byteLength(body) > 1024) return res.writeHead(413).end()
    } catch {
      return res.writeHead(400).end()
    }
  } else if (req.method !== 'GET') return res.writeHead(405).end()
  const ip = req.headers['x-vercel-forwarded-for']
  const request = new Request('https://' + host + target, { method: req.method, headers, body })
  const result = await handle(request, { ip: typeof ip === 'string' && isIP(ip) ? ip : 'unknown' })
  result.headers.forEach((value, key) => res.setHeader(key, value))
  res.statusCode = result.status
  res.end(Buffer.from(await result.arrayBuffer()))
}
