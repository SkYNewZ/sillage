import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const exec = promisify(execFile)
import { profile } from './profile.mjs'
const github = 'github.com'
const gitlab = 'gitlab.com'
export const hosts = [profile.forge, github, gitlab].filter(Boolean)
const enc = encodeURIComponent
export async function api(host, endpoint, ...flags) {
  if (!hosts.includes(host)) throw Error('Unsupported host')
  const { stdout } = await exec(
    host === gitlab ? 'glab' : 'gh',
    ['api', '--hostname', host, endpoint, ...flags],
    { timeout: 60000, maxBuffer: 32 * 1024 * 1024 },
  )
  return JSON.parse(stdout)
}
export async function pages(get, endpoint) {
  const all = []
  for (let page = 1; ; page++) {
    const items = await get(endpoint + (endpoint.includes('?') ? '&' : '?') + 'per_page=100&page=' + page)
    if (!Array.isArray(items)) throw Error('Incomplete collection')
    if (page > 1 && items.length && all.at(-100)?.id === items[0].id) throw Error('Repeated page')
    all.push(...items)
    if (items.length < 100) return all
  }
}
function link(value, host) {
  try {
    const u = new URL(value)
    if (u.origin === 'https://' + host) return u.origin + u.pathname
  } catch {}
}
export async function inventory(host) {
  const lab = host === gitlab
  const get = (path) => api(host, path)
  const [user, items] = await Promise.all([
    get('user'),
    pages(get, lab ? 'projects?membership=true' : 'user/repos'),
  ])
  return items.map((r) => {
    const fullName = lab ? r.path_with_namespace : r.full_name
    const url = link(lab ? r.web_url : r.html_url, host)
    if (!url || !fullName || !r.id) throw Error('Invalid project')
    return {
      host,
      id: r.id,
      fullName,
      url,
      mirrorUrl: hosts.map((h) => link(r.mirror_url || (r.mirror ? r.import_url : null), h)).find(Boolean),
      user: user.login || user.username,
      description: r.description?.trim().slice(0, 240),
      tech: [r.language].filter(Boolean),
      archived: r.archived,
      branch: r.default_branch,
      activity: r.pushed_at || r.last_activity_at,
      fork: !!(r.fork || r.forked_from_project),
    }
  })
}
export function latest(runs, sha) {
  const result = new Map()
  for (const run of runs) {
    if (run.head_sha !== sha) continue
    const k = `${run.workflow_id || run.name}:${run.event || ''}`
    if (result.has(k) && result.get(k).id >= run.id) continue
    const raw = run.conclusion || run.status
    const state =
      {
        success: 'ok',
        failure: 'fail',
        failed: 'fail',
        timed_out: 'fail',
        startup_failure: 'fail',
        action_required: 'fail',
        cancelled: 'cancel',
        canceled: 'cancel',
        skipped: 'skip',
        neutral: 'skip',
        queued: 'wait',
        pending: 'wait',
        waiting: 'wait',
        in_progress: 'running',
        running: 'running',
        requested: 'wait',
        created: 'wait',
        manual: 'wait',
      }[raw] || 'unknown'
    result.set(k, { id: run.id, state, name: run.name, url: run.html_url, at: run.updated_at })
  }
  return [...result.values()]
}
async function githubPRs(r) {
  const [owner, name] = r.fullName.split('/')
  const prs = []
  let cursor,
    limit = r.detail?.prs?.length > 1000 ? 20 : 100
  do {
    const query = `query($owner:String!,$name:String!,$after:String){
      repository(owner:$owner,name:$name){pullRequests(states:OPEN,first:${limit},after:$after){
        pageInfo{endCursor hasNextPage}
        nodes{number title url isDraft headRefName headRefOid updatedAt isCrossRepository mergeable viewerDidAuthor
          reviewRequests(first:10){nodes{requestedReviewer{...on User{login}}}}
          commits(last:1){nodes{commit{statusCheckRollup{state}}}}
        }
      }}
    }`
    const request = (text) =>
      api(
        github,
        'graphql',
        '-f',
        'query=' + text,
        '-f',
        'owner=' + owner,
        '-f',
        'name=' + name,
        ...(cursor ? ['-f', 'after=' + cursor] : []),
      )
    const { data } = await request(query).catch((e) => {
      if (!/50[234]/.test(e.stderr)) throw e
      limit = 20
      return request(query.replace('first:100', 'first:20'))
    })
    const page = data.repository.pullRequests
    for (const p of page.nodes) {
      prs.push({
        n: p.number,
        title: p.title,
        url: link(p.url, github),
        draft: p.isDraft,
        branch: p.headRefName,
        sha: p.headRefOid,
        at: p.updatedAt,
        mine: p.viewerDidAuthor,
        conflict: p.mergeable === 'CONFLICTING',
        review: p.reviewRequests.nodes.some((v) => v.requestedReviewer?.login === r.user),
        checks: p.commits.nodes[0]?.commit.statusCheckRollup?.state,
      })
    }
    cursor = page.pageInfo.hasNextPage && page.pageInfo.endCursor
  } while (cursor)
  return prs
}
async function inspectGitHub(r, get, base) {
  if (r.host === github) return githubPRs(r)
  const pulls = await pages(get, base + '/pulls?state=open')
  const prs = pulls.map((p) => ({
    n: p.number,
    title: p.title,
    url: link(p.html_url, r.host),
    draft: p.draft,
    branch: p.head.ref,
    sha: p.head.sha,
    at: p.updated_at,
    review: p.requested_reviewers?.some((v) => v.login === r.user),
    mine: p.user?.login === r.user,
    conflict: p.mergeable === false,
  }))
  for (const p of prs.filter((p) => !p.draft)) {
    const info = await get(base + '/pulls/' + p.n).catch(() => null)
    p.conflict ||= info?.mergeable === false || info?.mergeable_state === 'dirty'
  }
  return prs
}
export async function inspect(r) {
  const lab = r.host === gitlab
  const base = lab ? 'projects/' + r.id : 'repos/' + r.fullName.split('/').map(enc).join('/')
  const get = (path) => api(r.host, path)
  const at = new Date().toISOString()
  const detail = { at, prs: null, ci: [], state: 'unknown' }
  if (lab) r.tech = Object.keys(await get(base + '/languages').catch(() => ({}))).slice(0, 3)
  try {
    detail.prs = lab
      ? (await pages(get, base + '/merge_requests?state=opened')).map((p) => ({
          n: p.iid,
          title: p.title,
          url: link(p.web_url, r.host),
          draft: p.draft,
          sha: p.sha,
          branch: p.source_branch,
          at: p.updated_at,
          review: p.reviewers?.some((v) => v.username === r.user),
          mine: p.author?.username === r.user,
          conflict: p.has_conflicts,
        }))
      : await inspectGitHub(r, get, base)
  } catch (e) {
    detail.prError = true
    console.error('PR', e.stderr?.slice(0, 200) || e.name)
  }
  try {
    const branch = await get(base + (lab ? '/repository' : '') + '/branches/' + enc(r.branch))
    const sha = branch.commit.sha || branch.commit.id
    if (!sha) return detail
    const refs = [{ sha, branch: r.branch }, ...(detail.prs || [])]
    let configured
    for (const ref of refs) {
      if (ref.n && r.host === github && refs.length > 21) {
        const state =
          { SUCCESS: 'ok', FAILURE: 'fail', ERROR: 'fail', PENDING: 'wait', EXPECTED: 'wait' }[ref.checks] ||
          'empty'
        detail.ci.push({ state, n: ref.n, branch: ref.branch, url: ref.url + '/checks', name: 'Contrôles' })
        continue
      }
      if (!ref.sha) {
        detail.ci.push({ state: 'unknown', branch: ref.branch, n: ref.n })
        continue
      }
      const runs = lab
        ? (await get(base + '/pipelines?per_page=1&sha=' + enc(ref.sha))).map((p) => ({
            ...p,
            head_sha: p.sha,
            html_url: p.web_url,
            name: 'Pipeline',
          }))
        : (await get(base + '/actions/runs?per_page=100&head_sha=' + enc(ref.sha))).workflow_runs
      const current = latest(runs, ref.sha)
      if (!current.length) {
        if (lab && configured === undefined)
          configured = await get(base + '/repository/files/.gitlab-ci.yml?ref=' + enc(r.branch))
            .then(() => true)
            .catch(() => undefined)
        if (!lab && configured === undefined)
          configured = (await get(base + '/actions/workflows?per_page=1')).workflows.length > 0
        current.push({ state: configured === false ? 'none' : 'empty' })
      }
      detail.ci.push(
        ...current.map((c) => ({ ...c, url: link(c.url, r.host), branch: ref.branch, n: ref.n })),
      )
    }
    detail.state = 'ready'
  } catch {
    detail.ci.push({ state: 'unknown' })
  }
  return detail
}
