import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'

const exec = promisify(execFile)
const ENV = () => ({
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GIT_OPTIONAL_LOCKS: '0',
  LC_ALL: 'en_US.UTF-8',
})
const SKIP = [
  'node_modules',
  'bower_components',
  'vendor',
  '.venv',
  'venv',
  '.tox',
  '__pycache__',
  '.mypy_cache',
  '.pytest_cache',
  'target',
  'dist',
  'build',
  '.build',
  'out',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.turbo',
  '.parcel-cache',
  '.cache',
  'coverage',
  '.gradle',
  '.terraform',
  'Pods',
  'DerivedData',
  '.pnpm-store',
  '.yarn',
  '.expo',
]
const LANG = {
  ts: 'TypeScript',
  tsx: 'TypeScript',
  mts: 'TypeScript',
  cts: 'TypeScript',
  js: 'JavaScript',
  jsx: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  py: 'Python',
  rs: 'Rust',
  go: 'Go',
  swift: 'Swift',
  kt: 'Kotlin',
  kts: 'Kotlin',
  java: 'Java',
  rb: 'Ruby',
  php: 'PHP',
  c: 'C',
  h: 'C',
  cc: 'C++',
  cpp: 'C++',
  cxx: 'C++',
  hpp: 'C++',
  cs: 'C#',
  m: 'Objective-C',
  mm: 'Objective-C',
  sh: 'Shell',
  bash: 'Shell',
  zsh: 'Shell',
  lua: 'Lua',
  dart: 'Dart',
  ex: 'Elixir',
  exs: 'Elixir',
  scala: 'Scala',
  vue: 'Vue',
  svelte: 'Svelte',
  astro: 'Astro',
  html: 'HTML',
  css: 'CSS',
  scss: 'CSS',
  sql: 'SQL',
  tf: 'HCL',
  nix: 'Nix',
  zig: 'Zig',
  ino: 'Arduino',
  scad: 'OpenSCAD',
  ipynb: 'Jupyter Notebook',
  r: 'R',
  jl: 'Julia',
  hs: 'Haskell',
  ml: 'OCaml',
  clj: 'Clojure',
  erl: 'Erlang',
  ps1: 'PowerShell',
}
const MARKERS = new Set([
  'package.json',
  'Cargo.toml',
  'pyproject.toml',
  'requirements.txt',
  'go.mod',
  'Gemfile',
  'composer.json',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'Package.swift',
  'CMakeLists.txt',
  'Makefile',
  'platformio.ini',
  'Dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'compose.yml',
  'compose.yaml',
  'fly.toml',
  'vercel.json',
  'netlify.toml',
  'wrangler.toml',
  'Procfile',
  'app.yaml',
  'serverless.yml',
  'deno.json',
])
const ICONS = [
  /^apple-touch-icon(-\d+x\d+)?(-precomposed)?\.png$/i,
  /^(app-?)?icon[\w-]*\.(png|svg)$/i,
  /^(favicon|mark)\.(svg|png|ico)$/i,
]
const ICON_MAX = 32 * 1024

const inside = (p, dir) => p === dir || p.startsWith(dir.endsWith(path.sep) ? dir : dir + path.sep)
const skipped = (rel) => rel.split('/').some((s) => SKIP.includes(s))

async function sh(cmd, args, encoding = 'utf8') {
  return (await exec(cmd, args, { env: ENV(), maxBuffer: 512 << 20, encoding })).stdout
}
const git = (gitDir, args, enc) =>
  sh('git', ['--git-dir', gitDir, '-c', 'core.fsmonitor=false', ...args], enc)
const tryGit = (...a) => git(...a).catch(() => '')

async function pool(items, n, fn) {
  const out = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k])
      }
    }),
  )
  return out
}

export function httpsUrl(raw) {
  const s = String(raw ?? '').trim()
  let host, p
  const scp = !/^[a-z][\w+.-]*:\/\//i.test(s) && s.match(/^(?:[^@/\s]+@)?([\w.-]+):(.+)$/)
  if (scp) [, host, p] = scp
  else {
    try {
      const u = new URL(s)
      if (!/^(https?|ssh|git|git\+ssh):$/.test(u.protocol)) return ''
      host = u.hostname
      p = u.pathname
    } catch {
      return ''
    }
  }
  p = p.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '')
  if (!/^[a-z0-9.-]+$/i.test(host) || !/^[\w.~%+-]+(\/[\w.~%+-]+)*$/.test(p)) return ''
  return `https://${host.toLowerCase()}/${p}`
}

export function safeText(s, max = 160) {
  if (typeof s !== 'string') return null
  const t = s
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!t || /ghp_|github_pat_|glpat-|xox[bp]-|AKIA[0-9A-Z]{8}|-----BEGIN|:\/\/[^/\s]+@/.test(t)) return null
  return t.length > max ? t.slice(0, max - 1) + '…' : t
}

function describe(name, text) {
  if (name === 'package.json') {
    try {
      return safeText(JSON.parse(text).description)
    } catch {
      return null
    }
  }
  const m = text.match(/^\s*description\s*=\s*"([^"\n]*)"/m)
  return m ? safeText(m[1]) : null
}

function techOf(paths) {
  const n = {}
  for (const p of paths) {
    if (skipped(p)) continue
    const l = LANG[path.extname(p).slice(1).toLowerCase()]
    if (l) n[l] = (n[l] || 0) + 1
  }
  return Object.entries(n)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([l]) => l)
}

export function iconUri(name, buf) {
  if (buf.length > ICON_MAX) return null
  const ext = path.extname(name).toLowerCase()
  if (ext === '.png' && buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])))
    return 'data:image/png;base64,' + buf.toString('base64')
  if (ext === '.ico' && buf.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0])))
    return 'data:image/x-icon;base64,' + buf.toString('base64')
  if (ext === '.svg') {
    const t = buf.toString('utf8')
    if (
      !/<svg[\s>]/i.test(t) ||
      /<script|<foreignObject|<!ENTITY|<!DOCTYPE|\bon[a-z]+\s*=|javascript:|@import|url\(\s*['"]?(?!#)|(?:href|src)\s*=\s*["']\s*(?!#|data:image\/(?:png|jpeg|gif);)/i.test(
        t,
      )
    )
      return null
    return 'data:image/svg+xml;base64,' + buf.toString('base64')
  }
  return null
}

async function findGits(root, exclude) {
  const tops = (await fs.readdir(root, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && !exclude.includes(d.name))
    .map((d) => path.join(root, d.name))
  const own = await fs.lstat(path.join(root, '.git')).then(
    (s) => !s.isSymbolicLink(),
    () => false,
  )
  if (!tops.length) return own ? [root] : []
  const out = await sh('fd', [
    '-HI0a',
    '--prune',
    '-t',
    'd',
    '-t',
    'f',
    ...SKIP.flatMap((s) => ['-E', s]),
    '^\\.git$',
    ...tops,
  ])
  return [
    ...(own ? [root] : []),
    ...out
      .split('\0')
      .filter(Boolean)
      .map((p) => path.dirname(p.replace(/\/+$/, ''))),
  ]
}

async function repoRecord(commonDir, out, excludeHosts) {
  const wl = await tryGit(commonDir, ['worktree', 'list', '--porcelain'])
  const trees = []
  for (const block of wl.split('\n\n')) {
    const p = block.match(/^worktree (.+)$/m)?.[1]
    if (!p || /^bare$/m.test(block) || out(p)) continue
    if (
      await fs.stat(p).then(
        (s) => s.isDirectory(),
        () => false,
      )
    )
      trees.push(p)
  }
  const main = trees[0] ?? (path.basename(commonDir) === '.git' ? path.dirname(commonDir) : commonDir)

  let remote = ''
  const mirrors = new Set(),
    urls = {},
    mirror = {}
  for (const line of (
    await tryGit(commonDir, ['config', '--local', '--get-regexp', '^remote\\..*\\.(url|mirror)$'])
  ).split('\n')) {
    const m = line.match(/^remote\.(.+)\.(url|mirror)(?: (.*))?$/)
    if (!m) continue
    if (m[2] === 'url') (urls[m[1]] ??= []).push(m[3] ?? '')
    else mirror[m[1]] = m[3] === undefined || /^(true|yes|on|1)$/i.test(m[3])
  }
  for (const [name, list] of Object.entries(urls))
    for (const u of list) {
      const h = httpsUrl(u)
      if (h && excludeHosts.includes(new URL(h).hostname)) return null
      if (!h) continue
      if (name === 'origin' && !remote) remote = h
      if (mirror[name]) mirrors.add(h)
    }

  const ts = (
    await tryGit(commonDir, [
      'for-each-ref',
      '--sort=-committerdate',
      '--count=1',
      '--format=%(committerdate:unix)',
      'refs/heads',
    ])
  ).trim()
  const files = []
  for (const e of (await tryGit(commonDir, ['ls-tree', '-r', '-l', '-z', 'HEAD'])).split('\0')) {
    const m = e.match(/^(\d+) blob ([0-9a-f]+) +(\d+)\t(.+)$/s)
    if (m && m[1] !== '120000' && m[1] !== '160000') files.push({ sha: m[2], size: +m[3], path: m[4] })
  }
  const blob = (f) => git(commonDir, ['cat-file', 'blob', f.sha], 'buffer')

  let icon = null
  const icons = files
    .filter((f) => !skipped(f.path) && f.size <= ICON_MAX && ICONS.some((r) => r.test(path.basename(f.path))))
    .map((f) => ({
      f,
      rank: ICONS.findIndex((r) => r.test(path.basename(f.path))),
      depth: f.path.split('/').length,
    }))
    .sort((a, b) => a.rank - b.rank || a.depth - b.depth || a.f.path.localeCompare(b.f.path))
  for (const { f } of icons.slice(0, 5))
    if ((icon = iconUri(f.path, await blob(f).catch(() => Buffer.alloc(0))))) break

  let description = null
  for (const name of ['package.json', 'Cargo.toml', 'pyproject.toml']) {
    const f = files.find((x) => x.path === name && x.size <= 256 * 1024)
    if (f && (description = describe(name, (await blob(f).catch(() => '')).toString()))) break
  }

  return {
    path: main,
    commonDir,
    remote,
    mirrors: [...mirrors],
    trees: trees.length ? trees : [main],
    activity: ts ? new Date(+ts * 1000).toISOString() : null,
    tech: techOf(files.map((f) => f.path)),
    icon,
    candidate: false,
    description,
  }
}

async function candidate(dir) {
  const out = await sh('fd', [
    '-HI0a',
    '-t',
    'f',
    '--max-depth',
    '3',
    '--max-results',
    '5000',
    ...SKIP.flatMap((s) => ['-E', s]),
    '-E',
    '.git',
    '.',
    dir,
  ]).catch(() => '')
  const files = out.split('\0').filter(Boolean)
  const rel = files.map((f) => path.relative(dir, f))
  const relevant = files.filter(
    (f, i) =>
      MARKERS.has(path.basename(f)) || (LANG[path.extname(f).slice(1).toLowerCase()] && !skipped(rel[i])),
  )
  if (!relevant.length) return null
  const times = await Promise.all(
    relevant.slice(0, 2000).map((f) =>
      fs.lstat(f).then(
        (s) => s.mtimeMs,
        () => 0,
      ),
    ),
  )
  let description = null
  const pkg = path.join(dir, 'package.json')
  const st = await fs.lstat(pkg).catch(() => null)
  if (st?.isFile() && st.size <= 256 * 1024)
    description = describe('package.json', await fs.readFile(pkg, 'utf8'))
  const max = Math.max(...times)
  return {
    path: dir,
    commonDir: '',
    remote: '',
    mirrors: [],
    trees: [dir],
    activity: max > 0 ? new Date(max).toISOString() : null,
    tech: techOf(rel),
    icon: null,
    candidate: true,
    description,
  }
}

export async function scan(root, { exclude = [], excludeHosts = [] } = {}) {
  try {
    root = await fs.realpath(root)
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const ignored = exclude.map((name) => path.join(root, name))
  const paths = ignored.concat(await Promise.all(ignored.map((p) => fs.realpath(p).catch(() => p))))
  const out = (p) => paths.some((dir) => inside(p, dir))
  const dirs = (await findGits(root, exclude)).filter((d) => !out(d))

  const commons = new Set()
  await pool(dirs, 8, async (d) => {
    const r = await sh('git', [
      '-C',
      d,
      '-c',
      'core.fsmonitor=false',
      'rev-parse',
      '--path-format=absolute',
      '--git-common-dir',
      '--show-superproject-working-tree',
    ]).catch(() => '')
    const [common, superproject] = r.split('\n')
    if (common && !superproject && !out(common)) commons.add(path.normalize(common))
  })

  const records = (await pool([...commons], 8, (c) => repoRecord(c, out, excludeHosts)))
    .filter(Boolean)
    .map((r) => ({ ...r, trees: r.trees.filter((t) => !out(t)) }))

  const taken = [...dirs, ...records.flatMap((r) => r.trees)]
  const tops = (await fs.readdir(root, { withFileTypes: true }))
    .filter(
      (d) =>
        d.isDirectory() && !exclude.includes(d.name) && !d.name.startsWith('.') && !SKIP.includes(d.name),
    )
    .map((d) => path.join(root, d.name))
    .filter((p) => !taken.some((t) => inside(t, p) || inside(p, t)))
  const cands = (await pool(tops, 4, candidate)).filter(Boolean)

  return [...records, ...cands].sort((a, b) => a.path.localeCompare(b.path))
}

async function split(dir, holes, pieces) {
  if (holes.includes(dir)) return 0
  if (!holes.length) {
    pieces.push(dir)
    return 0
  }
  let kb = await fs.lstat(dir).then(
    (s) => s.blocks / 2,
    () => 0,
  )
  for (const d of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, d.name)
    const h = holes.filter((x) => inside(x, p))
    if (h.length && d.isDirectory()) kb += await split(p, h, pieces)
    else pieces.push(p)
  }
  return kb
}

export async function measure(locals) {
  const roots = locals.map((e) => [...new Set((e.trees?.length ? e.trees : [e.path]).filter(Boolean))])
  const owner = new Map(),
    extra = new Array(locals.length).fill(0),
    missing = new Array(locals.length).fill(false)
  for (const [i, mine] of roots.entries()) {
    const others = roots.flatMap((r, j) => (j === i ? [] : r))
    for (const t of mine) {
      if (mine.some((o) => o !== t && inside(t, o))) continue // nested worktree: counted by its parent tree
      if (
        !(await fs.lstat(t).then(
          (s) => s.isDirectory(),
          () => false,
        ))
      ) {
        missing[i] = true
        continue
      }
      const pieces = []
      extra[i] += await split(
        t,
        others.filter((o) => o !== t && inside(o, t)),
        pieces,
      )
      for (const p of pieces) if (!owner.has(p)) owner.set(p, i)
    }
  }
  // One du call so each hard link is counted once across all projects.
  // shortcut: a single argv, may exceed ARG_MAX with tens of thousands of pieces; chunk by inode set if it ever does.
  const args = [...owner.keys()]
  let stdout = '',
    stderr = '',
    failed = false
  if (args.length) {
    try {
      ;({ stdout, stderr } = await exec('du', ['-sk', '--', ...args], { maxBuffer: 64 << 20, env: ENV() }))
    } catch (e) {
      ;({ stdout = '', stderr = '' } = e)
      failed = !stdout
    }
  }
  const kb = new Map()
  for (const line of stdout.split('\n')) {
    const t = line.indexOf('\t')
    if (t > 0) kb.set(line.slice(t + 1).normalize(), +line.slice(0, t))
  }
  const errs = stderr
    .split('\n')
    .map((l) => l.match(/^du: (.+): [^:]+$/)?.[1])
    .filter(Boolean)
  locals.forEach((e, i) => {
    let total = extra[i],
      partial = missing[i] || failed
    for (const [p, o] of owner) {
      if (o !== i) continue
      if (kb.has(p.normalize())) total += kb.get(p.normalize())
      else partial = true
      if (errs.some((x) => inside(x, p))) partial = true
    }
    e.bytes = failed ? null : Math.round(total * 1024)
    e.partial = partial
  })
  return locals
}
