import { profile } from './profile.mjs'
import { existsSync, readFileSync, renameSync, writeFileSync, unlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { scan, measure } from './local.mjs'
import { hosts } from './remote.mjs'
import { load, save, refresh } from './sync.mjs'
import { assets } from './assets.mjs'
import { catalog } from './catalog.mjs'

const publish = (name, value) => {
  const file = 'published/' + name + '.json'
  writeFileSync(file + '.tmp', JSON.stringify(value), { mode: 0o600 })
  renameSync(file + '.tmp', file)
}

function snapshot() {
  const sources = hosts.map((host) => ({ ...load(host, { repos: [] }), host }))
  const media = load('assets')
  for (const r of sources.find((s) => s.host === 'github.com').repos) {
    const entry = media[r.id]
    if (entry) {
      r.icon = entry.icon
      if (entry.tech.length) r.tech = entry.tech
    }
  }
  let projects = catalog(sources, load('local', []))
  for (const p of projects) {
    p.display = profile.display?.[p.name]
    p.description = profile.descriptions?.[p.name] || p.description
  }
  if (!projects.length && existsSync('published/catalog.json')) {
    projects = JSON.parse(readFileSync('published/catalog.json', 'utf8')).projects
  }
  publish('catalog', {
    projects,
    sources: sources.map(({ host, at, error, repos }) => ({ host, at, error, count: repos.length })),
  })
}

async function local() {
  const rows = await scan(homedir() + '/src', profile)
  await measure(rows)
  save('local', rows)
}

let busy = false,
  localError = false,
  last = 0
function heartbeat() {
  publish('status', { busy, localError, last, heartbeat: Date.now() })
}

function take(signal) {
  try {
    unlinkSync('requests/' + signal)
    return true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return false
  }
}

async function tick() {
  if (busy) return
  const force = take('refresh')
  const visit = take('visit')
  if (!force && (!visit || Date.now() - last < 300000)) return
  busy = true
  last = Date.now()
  heartbeat()
  const progress = setInterval(snapshot, 10000)
  try {
    const results = await Promise.allSettled([local(), ...hosts.map((h) => refresh(h, force))])
    localError = results[0].status === 'rejected'
    snapshot()
    await assets(load('github.com', { repos: [] }).repos).catch(() => {})
    snapshot()
  } finally {
    clearInterval(progress)
    busy = false
    heartbeat()
  }
}

snapshot()
if (process.argv.includes('--snapshot')) process.exit(0)
heartbeat()
setInterval(heartbeat, 10000)
setInterval(tick, 1000)
tick()
