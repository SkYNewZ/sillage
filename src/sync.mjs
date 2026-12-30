import { profile } from './profile.mjs'
import { mkdirSync, writeFileSync, readFileSync, renameSync } from 'node:fs'
import { inventory, inspect, hosts } from './remote.mjs'
process.umask(0o077)
mkdirSync('.cache', { recursive: true, mode: 0o700 })
export function load(name, fallback = {}) {
  try {
    return JSON.parse(readFileSync('.cache/' + name + '.json'))
  } catch {
    return fallback
  }
}
export function save(name, value) {
  const file = '.cache/' + name + '.json'
  writeFileSync(file + '.tmp', JSON.stringify(value), { mode: 0o600 })
  renameSync(file + '.tmp', file)
}
export async function refresh(host, force = false) {
  const source = load(host, { repos: [] })
  try {
    const rows = await inventory(host)
    for (const r of rows) {
      const old = source.repos.find((o) => o.id === r.id)
      if (old) {
        r.aliases = [...new Set([...(old.aliases || []), old.url])].filter((u) => u !== r.url)
        r.detail = old.detail
        if (!r.tech.length) r.tech = old.tech
      }
    }
    source.repos = rows
    source.at = new Date().toISOString()
    source.error = false
    save(host, source)
    console.log(host, rows.length)
    const queue = rows
      .filter(
        (r) =>
          force ||
          !r.detail ||
          r.detail.prError ||
          r.host === 'gitlab.com' ||
          r.detail.ciStale ||
          r.detail.ci.some((c) => ['wait', 'running'].includes(c.state)) ||
          r.host === profile.forge ||
          (r.detail.prs?.length <= 1000 && Date.parse(r.activity) > Date.parse(r.detail.at)) ||
          Date.now() - Date.parse(r.detail.at) >
            (r.detail.prs?.length > 1000
              ? 21600000
              : r.detail.prs?.length || Date.now() - Date.parse(r.activity) < 2592000000
                ? 300000
                : 21600000),
      )
      .sort((a, b) => Date.parse(b.activity) - Date.parse(a.activity))
    let i = 0
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (queue.length) {
          const r = queue.shift(),
            old = r.detail,
            d = await inspect(r)
          if (d.state === 'unknown' && old?.ci?.length && old.state === 'ready') {
            d.ci = old.ci
            d.ciStale = old.ciStale || old.at
            d.state = 'ready'
          }
          if (!d.prs && old?.prs) {
            d.prs = old.prs
            d.prStale = old.prStale || old.at
          }
          r.detail = d
          if (++i % 4 === 0) save(host, source)
        }
      }),
    )
    console.log(host, 'checked', i)
  } catch (e) {
    source.error = /401|Unauthorized/.test(e.stderr) ? 'auth' : true
    console.error(host, e.code || 'inventory unavailable')
  }
  save(host, source)
}
if (import.meta.main) await Promise.all(hosts.map((h) => refresh(h)))
