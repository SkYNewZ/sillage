import { groups } from './identity.mjs'
import { basename } from 'node:path'

export function catalog(sources, locals, now = Date.now()) {
  const remotes = sources.flatMap((s) => s.repos.map((r) => ({ ...r, offline: s.error || false })))
  return groups(remotes, locals)
    .map(({ remotes, locals }) => {
      const main = remotes.find((r) => !r.mirrorUrl) || remotes[0]
      const path = locals[0]?.path
      const name = main?.fullName.split('/').pop() || basename(path)
      const prs = remotes.flatMap((r) =>
        (r.detail?.prs || []).map((p) => ({ ...p, host: r.host, stale: r.offline || r.detail.prStale })),
      )
      const ci = remotes.flatMap((r) =>
        (r.detail?.ci || [{ state: 'loading' }]).map((c) => ({
          ...c,
          host: r.host,
          stale: r.offline || r.detail?.ciStale,
        })),
      )
      const personal =
        locals.length > 0 ||
        remotes.some((r) => r.fullName.split('/')[0].toLowerCase() === r.user?.toLowerCase()) ||
        prs.some((p) => p.mine || p.review)
      const events = [
        ...locals.map((l) => [l.activity, l.candidate ? 'Modification' : 'Commit local']),
        ...remotes.map((r) => [r.activity, r.host === 'gitlab.com' ? 'Activité GitLab' : 'Push']),
        ...prs.filter((p) => personal || p.mine || p.review).map((p) => [p.at, 'PR #' + p.n]),
      ]
      const [at, event] =
        events
          .filter(([date]) => Date.parse(date) > 0)
          .sort((a, b) => Date.parse(b[0]) - Date.parse(a[0]))[0] || []
      const status =
        main && remotes.every((r) => r.archived)
          ? 'archive'
          : !at
            ? 'unknown'
            : now - Date.parse(at) <= 30 * 86400000
              ? 'active'
              : 'dormant'
      return {
        id: main ? main.host + '/' + main.id : path,
        name,
        status,
        personal,
        at,
        event,
        prs,
        ci,
        missing: remotes.some((r) => !r.detail?.prs),
        candidate: !!locals[0]?.candidate,
        icon: locals.find((l) => l.icon)?.icon || main?.icon,
        description: [...remotes, ...locals].find((x) => x.description)?.description,
        tech: [...new Set([...remotes, ...locals].flatMap((x) => x.tech || []))].slice(0, 4),
        remotes: remotes.map(({ host, url, fullName, branch, detail, fork }) => ({
          host,
          url,
          fullName,
          branch,
          at: detail?.at,
          fork,
        })),
        locals: locals.map(({ path, remote, trees, bytes, partial }) => ({
          path,
          remote,
          trees,
          bytes,
          partial,
        })),
        bytes:
          locals.length && locals.every((l) => l.bytes != null)
            ? locals.reduce((n, l) => n + l.bytes, 0)
            : null,
        worktrees: locals.reduce((n, l) => n + Math.max(0, l.trees.length - 1), 0),
      }
    })
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
}
