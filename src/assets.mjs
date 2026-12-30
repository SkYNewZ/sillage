import { api } from './remote.mjs'
import { iconUri } from './local.mjs'
import { load, save } from './sync.mjs'
const paths = [
  'public/apple-touch-icon.png',
  'public/favicon.svg',
  'public/favicon.ico',
  'favicon.ico',
  'favicon.png',
  'src/app/favicon.ico',
  'web/public/favicon.svg',
  'web/favicon.svg',
  'assets/logo.svg',
  'logo.svg',
  'logo.png',
  'icon.png',
]
export async function assets(repos) {
  const cache = load('assets')
  const missing = repos.filter((r) => !cache[r.id] || Date.now() - cache[r.id].at > 7 * 86400000)
  for (let j = 0; j < missing.length; j += 8) {
    const batch = missing.slice(j, j + 8)
    const query =
      '{' +
      batch
        .map((r, index) => {
          const [owner, name] = r.fullName.split('/').map(JSON.stringify)
          return `r${index}:repository(owner:${owner},name:${name}){languages(first:3,orderBy:{field:SIZE,direction:DESC}){nodes{name}} ${paths.map((path, k) => 'i' + k + ':object(expression:"HEAD:' + path + '"){...on Blob{oid byteSize}}').join(' ')}}`
        })
        .join(' ') +
      '}'
    const { data } = await api('github.com', 'graphql', '-f', 'query=' + query).catch(() => ({}))
    if (!data) continue
    for (const [index, r] of batch.entries()) {
      const row = data['r' + index]
      if (!row) continue
      const entry = { at: Date.now(), tech: row.languages.nodes.map((n) => n.name) }
      for (const [k, path] of paths.entries()) {
        const blob = row['i' + k]
        if (!blob?.oid || blob.byteSize > 32768) continue
        const content = await api('github.com', 'repos/' + r.fullName + '/git/blobs/' + blob.oid).catch(
          () => null,
        )
        if (content?.content) entry.icon = iconUri(path, Buffer.from(content.content, 'base64'))
        if (entry.icon) break
      }
      cache[r.id] = entry
    }
    save('assets', cache)
  }
}
if (import.meta.main) await assets(load('github.com').repos)
