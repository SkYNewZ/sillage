// scp-like "user@host:path"; host needs 2+ chars so "C:/dir" (Windows drive) is not a host.
const SCP = /^(?:[^@/\s]+@)?([^:/\s]{2,}):(?!\/\/)([^\\\s]+)$/

export function key(url) {
  if (typeof url !== 'string') return ''
  const s = url.trim()
  let host, path
  const scp = !s.includes('://') && SCP.exec(s)
  if (scp) [, host, path] = scp
  else {
    let u
    try {
      u = new URL(s)
    } catch {
      return ''
    }
    if (!/^(https?|ssh|git|git\+ssh):$/.test(u.protocol)) return ''
    // Port and credentials dropped: https:443 and ssh:22 name the same repo.
    host = u.hostname
    path = u.pathname
  }
  const parts = path
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean)
  if (!host || parts.length < 2 || parts.some((p) => p === '.' || p === '..')) return ''
  return [host, ...parts].join('/').toLowerCase()
}

export function groups(remotes = [], locals = []) {
  const items = [...remotes.map((o) => ({ o, remote: true })), ...locals.map((o) => ({ o, remote: false }))]
  const parent = items.map((_, i) => i)
  // shortcut: one stable id per host per group; a same-host mirror pair keeps only the first id for conflict checks.
  const ids = items.map(
    ({ o, remote }) =>
      new Map(remote && o.host && o.id != null ? [[String(o.host).toLowerCase(), String(o.id)]] : []),
  )
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const union = (a, b, force) => {
    a = find(a)
    b = find(b)
    if (a === b) return
    // Two different stable ids on one host are different repos, even if a URL collides (recreated repo).
    if (!force) for (const [h, id] of ids[b]) if (ids[a].has(h) && ids[a].get(h) !== id) return
    for (const [h, id] of ids[b]) if (!ids[a].has(h)) ids[a].set(h, id)
    parent[b] = a
  }
  const owner = new Map()
  const link = (i, k, force = false) => {
    if (!k) return
    if (owner.has(k)) union(owner.get(k), i, force)
    else owner.set(k, i)
  }
  const dir = (d) => (typeof d === 'string' && d.replace(/\/+$/, '') ? 'dir:' + d.replace(/\/+$/, '') : '')

  remotes.forEach((r, i) => {
    if (r.host && r.id != null) link(i, `id:${String(r.host).toLowerCase()}#${r.id}`)
    link(i, key(r.url))
    for (const a of r.aliases ?? []) link(i, key(a))
  })
  locals.forEach((l, j) => {
    const i = remotes.length + j
    link(i, dir(l.commonDir))
    link(i, key(l.remote))
  })
  // Mirrors last so their targets are already registered; explicit links may join different ids.
  remotes.forEach((r, i) => link(i, key(r.mirrorUrl), true))
  locals.forEach((l, j) => {
    for (const m of l.mirrors ?? []) link(remotes.length + j, key(m), true)
  })

  const out = new Map()
  items.forEach(({ o, remote }, i) => {
    const r = find(i)
    if (!out.has(r)) out.set(r, { remotes: [], locals: [] })
    out.get(r)[remote ? 'remotes' : 'locals'].push(o)
  })
  return [...out.values()]
}
