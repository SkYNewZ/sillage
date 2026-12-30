import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.mjs'
import { latest, pages } from '../src/remote.mjs'

test('Keep the last attempt per workflow, only for the current head', () => {
  const run = { name: 'Build', workflow_id: 1, head_sha: 'current', conclusion: 'failure' }
  const results = latest(
    [
      { ...run, id: 2, conclusion: 'success' },
      { ...run, id: 1 },
      { ...run, workflow_id: 2, id: 3 },
      { ...run, id: 4, head_sha: 'old' },
    ],
    'current',
  )
  assert.deepEqual(
    results.map((r) => r.state),
    ['ok', 'fail'],
  )
})
test('A pull request run cannot mask a failed push on the same commit', () => {
  const run = { workflow_id: 1, head_sha: 'head' }
  const results = latest(
    [
      { ...run, id: 2, event: 'pull_request', conclusion: 'success' },
      { ...run, id: 1, event: 'push', conclusion: 'failure' },
    ],
    'head',
  )
  assert.deepEqual(
    results.map((r) => r.state),
    ['ok', 'fail'],
  )
})
test('Keep every page, reject a failed second page', async () => {
  const rows = Array.from({ length: 100 }, (_, id) => ({ id }))
  assert.equal((await pages(async (p) => (p.endsWith('page=1') ? rows : [{ id: 100 }]), 'repos')).length, 101)
  await assert.rejects(pages(async (p) => (p.endsWith('page=1') ? rows : null), 'repos'))
})
test('A mirrored remote and two clones produce one record with both CI states, even offline', () => {
  const remote = {
    id: 1,
    host: 'example.org',
    url: 'https://example.org/org/app',
    fullName: 'org/app',
    user: 'org',
    activity: '2026-10-10',
    detail: { prs: [], ci: [{ state: 'fail' }] },
  }
  const mirror = {
    ...remote,
    id: 2,
    url: 'https://example.org/org/copy',
    mirrorUrl: remote.url,
    detail: { prs: [], ci: [{ state: 'ok' }] },
  }
  const clone = {
    path: '/src/one',
    remote: 'git@example.org:org/app.git',
    trees: ['/src/one', '/other'],
    bytes: 20,
    activity: '2026-12-01',
  }
  const sources = [{ error: true, repos: [remote, mirror] }]
  const now = Date.parse('2026-12-31')
  const ps = catalog(sources, [clone, { ...clone, path: '/src/two', trees: ['/src/two'], bytes: 50 }], now)
  assert.equal(ps.length, 1)
  assert.equal(ps[0].status, 'active')
  assert.equal(ps[0].bytes, 70)
  assert.equal(ps[0].worktrees, 1)
  assert.deepEqual(
    ps[0].ci.map((c) => [c.state, c.stale]),
    [
      ['fail', true],
      ['ok', true],
    ],
  )
  assert.equal(catalog(sources, [], now)[0].status, 'dormant')
  assert.equal(catalog([{ repos: [{ ...remote, archived: true }] }], [clone], now)[0].status, 'archive')
})
test('An unavailable source keeps the failure link without claiming zero pull requests', () => {
  const source = {
    error: true,
    repos: [
      {
        host: 'forge.example',
        id: 1,
        fullName: 'user/app',
        url: 'https://forge.example/user/app',
        detail: { prs: null, ci: [{ state: 'fail', url: 'https://forge.example/user/app/actions/runs/10' }] },
      },
    ],
  }
  const [p] = catalog([source], [])
  assert.equal(p.missing, true)
  assert.equal(p.ci[0].stale, true)
  assert.equal(p.ci[0].url, source.repos[0].detail.ci[0].url)
})
