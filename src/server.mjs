import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const files = {
  '/': 'index.html',
  '/app.js': 'app.js',
  '/style.css': 'style.css',
  '/font.css': 'font.css',
  '/mark.svg': 'mark.svg',
}
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' }
const origins = new Set(['http://127.0.0.1:4783', 'https://sillage.orb.local', 'http://sillage.orb.local'])

function signal(name) {
  try {
    writeFileSync('requests/' + name, '', { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
}

export function web() {
  return createServer((req, res) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    )
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const { host, origin } = req.headers
    if (
      !origins.has('http://' + host) ||
      (origin && (!origins.has(origin) || new URL(origin).host !== host)) ||
      (req.headers['sec-fetch-site'] === 'cross-site' && req.url !== '/')
    )
      return res.writeHead(403).end()
    try {
      if (req.url === '/refresh' && req.method === 'POST' && origin) {
        signal('refresh')
        return res.writeHead(202).end()
      }
      if (req.method !== 'GET') return res.writeHead(405).end()
      if (req.url === '/data') {
        signal('visit')
        const read = (name) => JSON.parse(readFileSync('published/' + name + '.json', 'utf8'))
        const status = existsSync('published/status.json') ? read('status') : {}
        const offline = !status.heartbeat || Date.now() - status.heartbeat > 35000
        const data = read('catalog')
        return res.writeHead(200, { 'Content-Type': 'application/json' }).end(
          JSON.stringify({
            ...data,
            ...status,
            offline,
            busy: !offline && (!status.last || status.busy || existsSync('requests/refresh')),
          }),
        )
      }
      if (!Object.hasOwn(files, req.url)) return res.writeHead(404).end()
      const file = files[req.url]
      const body = readFileSync('public/' + file)
      return res
        .writeHead(200, { 'Content-Type': types[file.split('.').pop()] + '; charset=utf-8' })
        .end(body)
    } catch {
      return res.writeHead(503).end()
    }
  })
}
if (import.meta.main) web().listen(4783, '0.0.0.0')
