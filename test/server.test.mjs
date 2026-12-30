import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { web } from '../src/server.mjs'

test('Publish a snapshot, retain the last catalogue offline and coalesce refresh signals', async (t) => {
  const cwd = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), 'sillage-publish-'))
  process.chdir(dir)
  const server = web()
  t.after(() => {
    server.close()
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  })
  for (const name of ['.cache', 'published', 'requests']) mkdirSync(name)
  const publish = () => execFileSync(process.execPath, [join(cwd, 'src/collector.mjs'), '--snapshot'])
  writeFileSync('.cache/local.json', JSON.stringify([{ path: '/src/app', trees: ['/src/app'] }]))
  publish()
  const first = readFileSync('published/catalog.json', 'utf8')
  writeFileSync('.cache/local.json', '[]')
  publish()
  assert.equal(first, readFileSync('published/catalog.json', 'utf8'))
  writeFileSync('.cache/github.com.json', JSON.stringify({ repos: [], error: true }))
  publish()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const get = (path, method = 'GET', origin = 'https://sillage.orb.local') =>
    new Promise((resolve, reject) => {
      request(
        {
          hostname: '127.0.0.1',
          port: server.address().port,
          path,
          method,
          headers: { host: 'sillage.orb.local', origin },
        },
        (res) => {
          let body = ''
          res.on('data', (x) => (body += x))
          res.on('end', () => resolve({ code: res.statusCode, body }))
        },
      )
        .on('error', reject)
        .end()
    })
  const data = JSON.parse((await get('/data')).body)
  assert.equal(data.offline, true)
  assert.equal(data.sources.find((s) => s.host === 'github.com').error, true)
  writeFileSync('published/status.json', JSON.stringify({ heartbeat: Date.now(), busy: false, last: 0 }))
  assert.equal(JSON.parse((await get('/data')).body).busy, true)
  assert.equal(data.projects[0].name, 'app')
  assert.equal((await get('/refresh', 'POST', 'https://other.example')).code, 403)
  assert.equal((await get('/.cache/local.json')).code, 404)
  for (let n = 0; n < 2; n++) assert.equal((await get('/refresh', 'POST')).code, 202)
  assert.deepEqual(readdirSync('requests').sort(), ['refresh', 'visit'])
})
