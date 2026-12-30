import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

Object.assign(process.env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' })
const { scan, measure, httpsUrl, iconUri } = await import('../src/local.mjs')

const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sillage-local-')))
const root = path.join(tmp, 'src')
test('A missing source folder is an empty local inventory', async () => {
  assert.deepEqual(await scan(path.join(tmp, 'missing')), [])
})
const MB = 1024 * 1024
const g = (cwd, ...a) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@e.x',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'protocol.file.allow=always',
      '-c',
      'init.defaultBranch=main',
      ...a,
    ],
    {
      cwd,
      env: {
        ...process.env,
        GIT_COMMITTER_DATE: '2026-12-01T10:00:00Z',
        GIT_AUTHOR_DATE: '2026-12-01T10:00:00Z',
      },
      stdio: 'pipe',
    },
  ).toString()
const put = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
}
const repo = (dir, files) => {
  fs.mkdirSync(dir, { recursive: true })
  g(dir, 'init', '-q')
  for (const [f, d] of Object.entries(files)) put(path.join(dir, f), d)
  g(dir, 'add', '-A')
  g(dir, 'commit', '-qm', 'init')
}
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>'
let res

before(async () => {
  const app = path.join(root, 'app')
  repo(app, {
    'package.json': JSON.stringify({ description: '  Tableau\nde bord ' }),
    'a.ts': '',
    'b.ts': '',
    'c.js': '',
    'public/favicon.svg': SVG,
    '.gitignore': 'wt\nnested\nnode_modules\n',
  })
  g(app, 'remote', 'add', 'origin', 'https://user:tok3n@github.com/me/app.git')
  g(app, 'remote', 'add', 'backup', 'git@forge.example.ts.net:me/app.git')
  g(app, 'config', 'remote.backup.mirror', 'true')
  g(app, 'remote', 'add', 'other', 'ssh://git@gitlab.com:2222/me/app.git')
  g(app, 'worktree', 'add', '-q', '-b', 'wt', 'wt')
  g(app, 'worktree', 'add', '-q', '-b', 'ext', path.join(tmp, 'ext-wt'))
  put(path.join(app, 'big.bin'), randomBytes(MB))
  repo(path.join(app, 'nested'), { 'main.rs': '' })
  put(path.join(app, 'nested', 'big.bin'), randomBytes(2 * MB))
  repo(path.join(app, 'node_modules', 'dep'), { 'x.js': '' })

  repo(path.join(root, 'lib'), { 'icon.svg': '<svg><script>alert(1)</script></svg>', 'lib.py': '' })
  g(app, 'submodule', 'add', '-q', path.join(root, 'lib'), 'sub')
  g(app, 'commit', '-qm', 'sub')

  repo(path.join(root, 'excluded', 'secret'), { 'x.c': '' })
  g(path.join(root, 'excluded', 'secret'), 'worktree', 'add', '-q', '-b', 'twt', path.join(root, 'twt'))
  repo(path.join(root, 'work'), { 'y.go': '' })
  g(path.join(root, 'work'), 'remote', 'add', 'origin', 'git@git.example.org:team/work.git')
  fs.symlinkSync(app, path.join(root, 'link'))
  repo(path.join(root, 'group', 'inner'), { 'z.swift': '' })

  put(path.join(root, 'tool', 'main.py'), '')
  put(path.join(root, 'tool', 'Dockerfile'), '')
  put(path.join(root, 'tool', 'big.bin'), randomBytes(3 * MB))
  fs.linkSync(path.join(root, 'tool', 'big.bin'), path.join(root, 'lib', 'hard.bin'))
  put(path.join(root, 'docs', 'notes.txt'), 'x')

  res = await scan(root, { exclude: ['excluded'], excludeHosts: ['git.example.org'] })
})
after(() => fs.rmSync(tmp, { recursive: true, force: true }))

const by = (p) => res.find((r) => r.path === path.join(root, p))

test('one record per common dir, exclusions', () => {
  assert.deepEqual(
    res.map((r) => path.relative(root, r.path)),
    ['app', 'app/nested', 'group/inner', 'lib', 'tool'],
  )
})

test('git record fields', () => {
  const app = by('app')
  assert.equal(app.commonDir, path.join(root, 'app', '.git'))
  assert.equal(app.remote, 'https://github.com/me/app')
  assert.deepEqual(app.mirrors, ['https://forge.example.ts.net/me/app'])
  assert.deepEqual(
    app.trees.sort(),
    [path.join(root, 'app'), path.join(root, 'app', 'wt'), path.join(tmp, 'ext-wt')].sort(),
  )
  assert.equal(app.activity, '2026-12-01T10:00:00.000Z')
  assert.deepEqual(app.tech, ['TypeScript', 'JavaScript'])
  assert.equal(app.icon, 'data:image/svg+xml;base64,' + Buffer.from(SVG).toString('base64'))
  assert.equal(app.description, 'Tableau de bord')
  assert.equal(app.candidate, false)
  assert.equal(by('lib').icon, null)
  assert.equal(by('lib').remote, '')
})

test('candidate for top-level non-git code dir', () => {
  const t = by('tool')
  assert.equal(t.candidate, true)
  assert.deepEqual(t.tech, ['Python'])
  assert.match(t.activity, /^\d{4}-\d\d-\d\dT/)
})

test('measure: nested projects, worktrees and hard links counted once', async () => {
  await measure(res)
  for (const r of res) assert.equal(r.partial, false, r.path)
  const kb = (r) => by(r).bytes / MB
  assert.ok(kb('app') >= 1 && kb('app') < 1.9, `app ${kb('app')}`) // excludes nested 2 MB
  assert.ok(kb('app/nested') >= 2 && kb('app/nested') < 2.5)
  assert.ok(kb('lib') + kb('tool') < 3.6, `hard link double counted: ${kb('lib') + kb('tool')}`)
  const gone = [{ path: path.join(tmp, 'missing'), trees: [path.join(tmp, 'missing')] }]
  await measure(gone)
  assert.equal(gone[0].partial, true)
})

test('url sanitizing and icon validation', () => {
  assert.equal(httpsUrl('ssh://git@host.x:22/a/b.git/'), 'https://host.x/a/b')
  assert.equal(httpsUrl('/local/path'), '')
  assert.equal(httpsUrl('file:///x/y'), '')
  assert.equal(iconUri('f.png', Buffer.from('notpng')), null)
  assert.equal(iconUri('f.svg', Buffer.from('<svg onload="x()"></svg>')), null)
  assert.equal(iconUri('f.svg', Buffer.from('<svg><image href="https://e.x/a.png"/></svg>')), null)
})

test('Measure accented directory names across Git and filesystem normalizations', async () => {
  const p = path.join(tmp, 'Marée')
  put(path.join(p, 'data'), randomBytes(65536))
  const [entry] = await measure([{ path: p.normalize(process.platform === 'darwin' ? 'NFD' : 'NFC') }])
  assert.equal(entry.partial, false)
  assert.ok(entry.bytes > 0)
})
