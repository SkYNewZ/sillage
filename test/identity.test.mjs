import { test } from 'node:test'
import assert from 'node:assert/strict'
import { key, groups } from '../src/identity.mjs'

test('key normalizes https, ssh and scp forms', () => {
  const k = 'example.com/acme/widget'
  for (const u of [
    'https://example.com/acme/widget',
    'https://user:tok@Example.COM:443/Acme/Widget.git/',
    'http://example.com/acme/widget/',
    'ssh://git@example.com:22/acme/widget.git',
    'git+ssh://git@example.com/acme/widget',
    'git://example.com/acme/widget.git',
    'git@example.com:acme/widget.git',
    'example.com:acme/widget',
    '  git@example.com:/acme/widget/  ',
  ])
    assert.equal(key(u), k, u)
  assert.equal(key('https://lab.example.org/grp/sub/proj.git'), 'lab.example.org/grp/sub/proj')
})

test('key returns empty string for invalid input', () => {
  for (const u of [
    undefined,
    null,
    42,
    '',
    '   ',
    'not a url',
    '/srv/repos/widget',
    'C:/repos/widget',
    'C:\\repos\\widget',
    'file:///srv/acme/widget',
    'https://example.com/acme',
    'https://example.com/',
    'ftp://example.com/acme/widget',
    'git@example.com:../acme/widget',
  ])
    assert.equal(key(u), '', String(u))
})

const ids = (gs) => gs.map((g) => [...g.remotes.map((r) => r.fullName), ...g.locals.map((l) => l.path)])

test('groups by stable host+id, aliases, clones and worktrees', () => {
  const remotes = [
    { host: 'example.com', id: 1, fullName: 'acme/widget', url: 'https://example.com/acme/widget' },
    {
      host: 'example.com',
      id: 1,
      fullName: 'acme/widget-renamed',
      url: 'https://example.com/acme/widget-renamed',
    },
    {
      host: 'example.com',
      id: 2,
      fullName: 'acme/gadget',
      url: 'https://example.com/acme/gadget',
      aliases: ['git@example.com:acme/old-gadget.git'],
    },
  ]
  const locals = [
    { path: '/w/widget', remote: 'git@example.com:acme/widget.git', commonDir: '/w/widget/.git' },
    { path: '/w/widget-wt', commonDir: '/w/widget/.git/' },
    { path: '/w/widget-copy', remote: 'https://tok@example.com/ACME/widget/' },
    { path: '/w/gadget', remote: 'https://example.com/acme/old-gadget' },
    { path: '/w/scratch' },
    { path: '/w/bad', remote: 'not a url' },
  ]
  assert.deepEqual(ids(groups(remotes, locals)), [
    ['acme/widget', 'acme/widget-renamed', '/w/widget', '/w/widget-wt', '/w/widget-copy'],
    ['acme/gadget', '/w/gadget'],
    ['/w/scratch'],
    ['/w/bad'],
  ])
})

test('keeps forks, homonyms and conflicting ids apart; no name guessing', () => {
  const remotes = [
    { host: 'example.com', id: 1, fullName: 'acme/widget', url: 'https://example.com/acme/widget' },
    { host: 'example.com', id: 9, fullName: 'me/widget', url: 'https://example.com/me/widget', fork: true },
    { host: 'other.org', id: 1, fullName: 'acme/widget', url: 'https://other.org/acme/widget' },
    { host: 'example.com', id: 5, fullName: 'acme/widget#recreated', url: 'https://example.com/acme/widget' },
  ]
  assert.deepEqual(ids(groups(remotes, [])), [
    ['acme/widget'],
    ['me/widget'],
    ['acme/widget'],
    ['acme/widget#recreated'],
  ])
})

test('follows explicit mirror links transitively', () => {
  const remotes = [
    { host: 'a.test', id: 1, fullName: 'a', url: 'https://a.test/o/r', mirrorUrl: 'https://b.test/o/r' },
    { host: 'b.test', id: 2, fullName: 'b', url: 'https://b.test/o/r', mirrorUrl: 'git@c.test:o/r.git' },
    { host: 'c.test', id: 3, fullName: 'c', url: 'https://c.test/o/r' },
    { host: 'd.test', id: 4, fullName: 'd', url: 'https://d.test/o/r' },
  ]
  const locals = [{ path: '/w/d', remote: 'https://d.test/o/r', mirrors: ['https://c.test/o/r'] }]
  assert.deepEqual(ids(groups(remotes, locals)), [['a', 'b', 'c', 'd', '/w/d']])
  assert.deepEqual(ids(groups(remotes.slice(0, 3).concat({ ...remotes[3] }), [])), [['a', 'b', 'c'], ['d']])
})

test('returns original objects untouched', () => {
  const remotes = [
    { host: 'example.com', id: 1, fullName: 'acme/w', url: 'https://example.com/acme/w', aliases: [] },
  ]
  const locals = [{ path: '/w', remote: 'https://example.com/acme/w', mirrors: [] }]
  const before = structuredClone([remotes, locals])
  const deepFreeze = (o) => (
    Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)),
    Object.freeze(o)
  )
  deepFreeze(remotes)
  deepFreeze(locals)
  const [g] = groups(remotes, locals)
  assert.equal(g.remotes[0], remotes[0])
  assert.equal(g.locals[0], locals[0])
  assert.deepEqual([remotes, locals], before)
  assert.deepEqual(groups(), [])
})
