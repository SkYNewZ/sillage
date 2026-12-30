const $ = (s) => document.querySelector(s)
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const paths = {
  home: 'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
  folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 10h18',
  pr: 'M6 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M6 16V8 M6 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5 M18 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5 M18 16V9q0-3-3-3h-3m3-3-3 3 3 3',
  ci: 'M2 12h5l3-9 4 18 3-9h5',
  archive: 'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0 M16 16l5 5',
  next: 'm9 6 6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  link: 'M5 19 19 5M7 5h12v12',
  sync: 'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  tree: 'M12 9V4m-7 11v-3h14v3 M9 3h6v5H9z M2 15h6v6H2zM16 15h6v6h-6z',
  mac: 'M4 4h16v13H4z M12 17v3m-4 1h8',
  filter: 'M3 7h5m4 0h9M3 17h10m4 0h4 M8 4h4v6H8z M13 14h4v6h-4z',
  copy: 'M9 9h11v12H9z M5 15H3V3h11v2',
  close: 'M6 6l12 12M6 18 18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  branch:
    'M6 3v13m12-8q0 7-12 8 M6 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5',
  fail: 'M8.8 8.8l6.4 6.4m0-6.4-6.4 6.4',
  ok: 'm7.5 12 3 3 6-6',
  wait: 'M12 7v5l3 2',
  unknown: 'M12 7v6m0 3v.1',
  dot: 'M8 12h8',
  gitlab: 'm2 12 3-9 3 7h8l3-7 3 9-10 9z M8 10l4 11 4-11',
  forge: 'm12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5m-9 5v10',
  github:
    'M12 2A10 10 0 0 0 9 21.5v-3q-4 1-5-2m16-10A10 10 0 0 0 12 2 M15 21.5a10 10 0 0 0 5-15 M9 19q0-2 1-3-6-1-4-7V6l3 1q3-1 6 0l3-1v3q2 6-4 7 1 1 1 3v2.5',
}
function i(k, size = 18) {
  const circle = ['ok', 'fail', 'wait', 'unknown', 'dot'].includes(k)
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${circle ? '<circle cx="12" cy="12" r="9.5"/>' : ''}<path d="${paths[k]}"/></svg>`
}
function coast() {
  let water = '',
    land = ''
  for (let j = 0; j < 21; j++) {
    let points = []
    for (let x = 0; x <= 610; x += 3) {
      const y =
        94 +
        j * 2.6 +
        (2 + j * 0.24) * Math.sin(x * 0.022 + j * 0.18) +
        2 * Math.cos(x * 0.035 - j * 0.28) +
        Math.sin(x * 0.09 + j * 0.5) * 0.8
      points.push(x + ',' + y.toFixed(1))
    }
    water += '<polyline points="' + points.join(' ') + '"/>'
  }
  for (let j = 0; j < 14; j++)
    land +=
      '<path d="M367 97 Q414 ' +
      (78 + j) +
      ' 437 ' +
      (81 + j) +
      ' T502 ' +
      (60 + j * 2) +
      ' T620 ' +
      (49 + j * 2) +
      '"/>'
  return `<svg viewBox="0 0 610 150" fill="none" aria-hidden="true">
 <circle cx="442" cy="56" r="22" fill="#ffb571"/><path d="M369 97Q414 78 437 81T502 60T620 49V99Z" fill="white"/>
 <g stroke="#86abe2" stroke-width=".8">${land}</g>
 <g stroke="#5089d7" stroke-width=".82">${water}</g>
 <g fill="#2054a3"><path d="M291 89L327 24 326 87Q309 83 291 89Z"/><path d="M331 30Q359 62 363 85L330 87Z" fill="#719fe0"/>
 <path d="M284 90L366 89 355 96 294 96Z"/><path d="M328 29v-9l-12 4Z" fill="#ed8138"/></g>
 <path d="M216 48q6-3 10 2 2-7 9-8m9-12q5-2 9 2 2-5 7-6m-2 28q4-2 7 2 2-5 6-5" stroke="#3268ad" stroke-width="1.6" stroke-linecap="round"/></svg>`
}
$('#sea').innerHTML = coast()
$('#burger').innerHTML = i('menu', 22)
$('#magnify').innerHTML = i('search', 22)
const labels = {
  home: 'Vue d’ensemble',
  folder: 'Tous les projets',
  pr: 'Pull requests',
  ci: 'Intégration continue',
  archive: 'Archives',
  todo: 'À traiter',
  candidate: 'Dossiers à confirmer',
  sources: 'Sources',
}
const states = {
  fail: 'Échec',
  running: 'En cours',
  wait: 'En attente',
  cancel: 'Annulée',
  ok: 'Réussie',
  skip: 'Ignorée',
  none: 'Sans CI',
  empty: 'Sans exécution',
  unknown: 'Indisponible',
  loading: 'Lecture…',
  local: 'Sans remote',
}
const source = (h) => (h === 'github.com' ? 'GitHub' : h === 'gitlab.com' ? 'GitLab' : h ? 'Forge' : 'Ce Mac')
const format = (d) =>
  d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : 'Date inconnue'
function ago(d) {
  if (!d) return '—'
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(d)) / 60000))
  return m < 1
    ? 'à l’instant'
    : m < 60
      ? m + ' min'
      : m < 1440
        ? Math.floor(m / 60) + ' h'
        : m < 43200
          ? Math.floor(m / 1440) + ' j'
          : new Date(d).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
            })
}
function size(n) {
  if (n == null) return 'Calcul…'
  const unit = n >= 2 ** 30 ? 3 : n >= 2 ** 20 ? 2 : 1
  return (
    (n / 1024 ** unit).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) +
    ' ' +
    ['', 'Kio', 'Mio', 'Gio'][unit]
  )
}
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const link = (url, body, cls = '', title = '') =>
  url
    ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(title)}">${body}</a>`
    : `<span class="${cls}" title="${esc(title)}">${body}</span>`
const button = (act, body, cls = '', label = '') =>
  `<button data-act="${esc(act)}" class="${cls}" ${label ? 'aria-label="' + esc(label) + '"' : ''}>${body}</button>`
const title = (p) => p.display || p.name
const description = (p) =>
  p.description ||
  (p.tech.length ? 'Projet ' + p.tech.join(' · ') : p.remotes[0]?.fullName || 'Dossier local')
function logo(p) {
  const letters = title(p)
    .split(/[ ._-]+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
  return p.icon
    ? `<img class="logo" src="${esc(p.icon)}" alt="">`
    : `<span aria-hidden="true" class="logo ink${Array.from(p.name).reduce((a, c) => a + c.charCodeAt(0), 0) % 6}">${esc(letters)}</span>`
}
let data = { projects: [], sources: [] },
  view = 'home',
  filters = {},
  projects = [],
  issues = [],
  pulls = [],
  matches = [],
  cursor = 0
const decisions = JSON.parse(localStorage.getItem('candidates') || '{}')
const finder = $('#finder'),
  detail = $('#detail')
function priority(p) {
  return (
    p.ci.find((c) => c.state === 'fail') ||
    p.ci.find((c) => ['running', 'wait', 'unknown', 'cancel'].includes(c.state)) ||
    p.ci.find((c) => c.state === 'ok') ||
    p.ci[0] || { state: p.locals[0]?.remote ? 'unknown' : 'local' }
  )
}
function status(c) {
  const symbol =
    { ok: 'ok', fail: 'fail', running: 'wait', wait: 'wait', unknown: 'unknown' }[c.state] || 'dot'
  return link(
    c.url,
    i(symbol, 16) + states[c.state] + (c.stale ? ' · cache' : ''),
    'state ' + c.state,
    [c.name, c.branch, c.at && format(c.at)].filter(Boolean).join(' · '),
  )
}
function prepare() {
  projects = data.projects.filter((p) => !p.candidate || decisions[p.id] === 'yes')
  issues = []
  pulls = []
  for (const p of projects) {
    const c = priority(p),
      pr = p.prs.find((v) => v.review) || p.prs.find((v) => v.conflict && (v.mine || p.personal))
    if (p.status !== 'archive' && (c.state === 'fail' || pr)) issues.push({ p, c, pr })
    for (const pr of p.prs) pulls.push({ p, pr })
  }
  pulls.sort((a, b) => Date.parse(b.pr.at) - Date.parse(a.pr.at))
  issues.sort((a, b) => Number(b.c.state === 'fail') - Number(a.c.state === 'fail'))
}
const projectButton = (p, body, cls) => button('project:' + p.id, body, cls)
function navigation() {
  const nav = (v, icon = v, count = '') =>
    button(
      'view:' + v,
      i(icon) + labels[v] + (count ? '<small>' + count + '</small>' : ''),
      view === v ? 'active' : '',
    )
  const candidates = data.projects.filter((p) => p.candidate && !decisions[p.id]).length
  $('#rail').innerHTML =
    `<a href="/" class="brand"><img src="/mark.svg" width="34" height="34" alt="">Sillage</a>
 ${button('search', i('search') + 'Rechercher<kbd>⌘ K</kbd>', 'search')}
 <nav>${nav('home')}${nav('folder', 'folder', projects.length)}${nav('pr')}${nav('ci')}${nav('archive')}</nav>
 <div class="sources"><strong>Sources</strong>${data.sources.map((s) => button(s.error ? 'view:sources' : 'source:' + s.host, i(source(s.host).toLowerCase()) + source(s.host) + (s.error ? '<small class="bad">À vérifier</small>' : '<small>' + s.count + '</small>'))).join('')}
 ${button('source:mac', i('mac') + 'Sur ce Mac<small>' + projects.filter((p) => p.locals.length).length + '</small>')}
 </div>
 <div class="bottom">${button('view:candidate', i('folder') + 'À confirmer<small>' + candidates + '</small>')}
 ${button('refresh', i('sync') + '<span>' + (data.busy ? 'Synchronisation…' : 'Actualiser') + '<small>' + (data.sources.some((s) => s.at) ? 'Dernier relevé à ' + new Date(Math.max(...data.sources.map((s) => Date.parse(s.at) || 0))).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'En attente') + '</small></span>', data.busy ? 'busy' : '')}</div>`
}
function section(name, route, count) {
  const suffix = count ? '<span class="num">' + count + '</span>' : ''
  return (
    '<div class="section"><h2>' +
    name +
    ' ' +
    suffix +
    '</h2>' +
    button('view:' + route, 'Tout voir ' + i('arrow', 15), 'more', 'Tout voir · ' + name) +
    '</div>'
  )
}
function issueRow({ p, c, pr }) {
  const fail = c.state === 'fail',
    ref = fail ? c : pr
  const workflow = c.name?.length > 35 ? (c.name.includes(' in /') ? 'Dépendances' : 'CI') : c.name || 'CI'
  const text = fail ? 'Échec · ' + workflow : pr.review ? 'Revue demandée' : 'Conflit de fusion'
  return `<div class="item">${button('project:' + p.id, logo(p), '', title(p))}<div>${projectButton(p, esc(title(p)), 'name')}
 ${link(ref.url, i(fail ? 'fail' : 'pr', 15) + esc(text) + (ref.n ? ' · #' + ref.n : '') + (ref.stale ? ' · cache' : ''), fail ? 'reason red' : 'reason')}</div>
 ${link(ref.url, i('link', 16), 'jump', 'Ouvrir ' + text)}</div>`
}
function pullRow({ p, pr }) {
  return `<div class="item pull">${i('pr', 20)}<div>${link(pr.url, esc(pr.title), 'name', pr.title)}
 <div class="sub">${projectButton(p, esc(title(p)), '')} #${pr.n}${pr.draft ? ' · Brouillon' : ''}${pr.conflict ? ' · Conflit' : ''}${pr.review ? ' · Revue demandée' : ''}${pr.stale ? ' · Cache' : ''}</div></div><time title="${format(pr.at)}">${ago(pr.at)}</time></div>`
}
function table(list) {
  if (!list.length) return empty()
  return (
    '<div class="table"><div class="row heading"><span>Projet</span><span>Technologies</span><span>CI</span><span>PR</span><span>Sur le Mac</span><span>Activité</span></div>' +
    list
      .map((p) => {
        const local = p.locals.length,
          c = priority(p)
        const number = p.prs.length || (p.missing ? '?' : local && !p.remotes.length ? '—' : '0')
        const prText = (p.prs.length ? i('pr', 15) : '') + number
        return `<div class="row" data-id="${esc(p.id)}">
 ${projectButton(p, logo(p) + '<span><b>' + esc(title(p)) + '</b><small>' + esc(description(p)) + '</small></span>', 'project')}
 <span class="tech">${esc(p.tech.slice(0, 2).join(' · ') || '—')}</span>
 ${status(c)}
 ${p.prs.length === 1 ? link(p.prs[0].url, prText, 'prs open', p.prs[0].title) : button('project:' + p.id, prText, 'prs' + (p.prs.length ? ' open' : ''), 'Pull requests de ' + title(p) + ' · ' + number)}
 <span class="disk">${local ? '<span title="Worktrees supplémentaires">' + i('tree', 14) + p.worktrees + '</span> · ' + (p.locals.some((l) => l.partial) ? '≈ ' : '') + size(p.bytes) : 'Non cloné'}</span>
 <time title="${esc(p.event)} · ${format(p.at)}">${ago(p.at)}</time></div>`
      })
      .join('') +
    '</div>'
  )
}
const empty = (text = 'Aucun projet pour ces filtres.') => '<div class="empty">' + text + '</div>'
function select(key, opts) {
  return (
    '<select aria-label="' +
    opts[0][1] +
    '" data-key="' +
    key +
    '">' +
    opts
      .map(
        ([k, label]) =>
          `<option value="${esc(k)}" ${(filters[key] || '') === k ? 'selected' : ''}>${esc(label)}</option>`,
      )
      .join('') +
    '</select>'
  )
}
function filtered() {
  return projects
    .filter(
      (p) =>
        (!filters.project || p.id === filters.project) &&
        (!filters.host ||
          (filters.host === 'mac' ? p.locals.length : p.remotes.some((r) => r.host === filters.host))) &&
        (!filters.state || p.status === filters.state) &&
        (!filters.ci || priority(p).state === filters.ci) &&
        (!filters.pr || (filters.pr === 'open' ? p.prs.length : !p.prs.length && !p.missing)) &&
        (!filters.local || !!p.locals.length === (filters.local === 'yes')),
    )
    .sort((a, b) =>
      filters.sort === 'name'
        ? title(a).localeCompare(title(b), 'fr')
        : filters.sort === 'size'
          ? (b.bytes ?? -1) - (a.bytes ?? -1)
          : 0,
    )
}
function render() {
  prepare()
  const focus = document.activeElement,
    key = focus.dataset.key,
    act = focus.dataset.act
  navigation()
  $('h1').textContent = labels[view]
  $('#date').textContent = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  $('#message').textContent = [
    data.offline ? 'Collecteur Mac indisponible. Dernier relevé conservé.' : '',
    data.localError ? 'Lecture locale incomplète. Le dernier relevé est conservé.' : '',
    ...data.sources
      .filter((s) => s.error)
      .map(
        (s) =>
          source(s.host) +
          (s.error === 'auth' ? ' · Accès refusé (HTTP 401)' : ' · Indisponible') +
          (s.at ? ' · Cache du ' + format(s.at) : ''),
      ),
  ]
    .filter(Boolean)
    .join(' · ')
  const recent = projects
    .filter((p) => p.status === 'active' && p.personal)
    .sort((a, b) => Number(!!b.locals.length) - Number(!!a.locals.length))
  let html = ''
  if (view === 'home') {
    const own = pulls.filter(({ p, pr }) => p.personal || pr.review || pr.mine)
    html = `<div class="brief"><section>${section('À traiter', 'todo', issues.length)}${issues.slice(0, 3).map(issueRow).join('') || empty('Aucune intervention signalée.')}</section>
 <section>${section('Pull requests', 'pr', own.length)}${own.slice(0, 3).map(pullRow).join('') || empty('Aucune PR personnelle connue.')}</section></div>
 ${section('Projets récents', 'folder')}${table(recent.slice(0, 12))}`
  } else if (view === 'sources') {
    html =
      data.sources
        .map(
          (s) =>
            '<section class="source"><h2>' +
            source(s.host) +
            '</h2><p>' +
            (s.error === 'auth'
              ? 'Accès refusé · HTTP 401. Vérifier la connexion ' +
                (s.host === 'gitlab.com' ? 'glab' : 'gh') +
                '.'
              : s.error
                ? 'Source indisponible.'
                : s.count + ' dépôts') +
            (s.at ? ' · Dernier relevé le ' + format(s.at) : '') +
            '</p></section>',
        )
        .join('') + button('refresh', i('sync') + 'Réessayer', 'action')
  } else if (view === 'candidate') {
    html =
      data.projects
        .filter((p) => p.candidate)
        .map(
          (p) =>
            '<div class="candidate">' +
            projectButton(p, esc(title(p)), 'name') +
            button(
              'yes:' + p.id,
              decisions[p.id] === 'yes' ? 'Confirmé' : 'Confirmer',
              decisions[p.id] === 'yes' ? 'active' : '',
            ) +
            button(
              'no:' + p.id,
              decisions[p.id] === 'no' ? 'Masqué' : 'Masquer',
              decisions[p.id] === 'no' ? 'active' : '',
            ) +
            '</div>',
        )
        .join('') || empty('Aucun dossier à confirmer.')
  } else if (view === 'todo') {
    html = issues.map(issueRow).join('') || empty('Aucune intervention signalée.')
  } else {
    const list = filtered()
    html =
      '<div class="tools">' +
      select('host', [['', 'Toutes les sources'], ...data.sources.map((s) => [s.host, source(s.host)])]) +
      select('state', [
        ['', 'Tous les états'],
        ['active', 'Actifs'],
        ['dormant', 'Dormants'],
        ['archive', 'Archivés'],
        ['unknown', 'Inconnus'],
      ]) +
      select('ci', [['', 'Toutes les CI'], ...Object.entries(states)]) +
      select('pr', [
        ['', 'Toutes les PR'],
        ['open', 'Avec PR'],
        ['closed', 'Sans PR'],
      ]) +
      select('local', [
        ['', 'Présence locale'],
        ['yes', 'Sur le Mac'],
        ['no', 'Non clonés'],
      ]) +
      select('sort', [
        ['', 'Activité récente'],
        ['name', 'Nom'],
        ['size', 'Espace disque'],
      ]) +
      button('reset', 'Effacer', 'more') +
      '</div>'
    if (view === 'pr') {
      const set = new Set(list),
        items = pulls.filter(({ p }) => set.has(p) && (!filters.mine || p.personal))
      html +=
        button('mine', filters.mine ? 'Inclure les projets tiers' : 'Mes projets uniquement', 'more') +
        '<p>' +
        items.length +
        ' PR ouvertes' +
        (list.some((p) => p.missing) ? ' · Données partielles' : '') +
        '</p>' +
        (items.slice(0, limit).map(pullRow).join('') || empty('Aucune PR connue.')) +
        (items.length > limit ? button('more', 'Afficher la suite', 'action') : '')
    } else
      html +=
        '<p class="count">' + list.length + ' projet' + (list.length === 1 ? '' : 's') + '</p>' + table(list)
  }
  $('#screen').innerHTML = !data.projects.length && data.busy ? empty('Lecture des projets…') : html
  if (key || act)
    document
      .querySelector(key ? '[data-key="' + key + '"]' : '[data-act="' + CSS.escape(act) + '"]')
      ?.focus({ preventScroll: true })
}
let limit = 100
function show(p) {
  detail.innerHTML =
    button('close', i('close', 22), 'x', 'Fermer') +
    logo(p) +
    '<h2 id="detailTitle">' +
    esc(title(p)) +
    '</h2><p>' +
    esc(description(p)) +
    '</p><p>' +
    esc(p.tech.join(' · ')) +
    '</p><p>' +
    { active: 'Actif', archive: 'Archivé', dormant: 'Dormant', unknown: 'Activité inconnue' }[p.status] +
    (p.at ? ' · ' + esc(p.event) + ' · ' + format(p.at) : '') +
    '</p>' +
    p.remotes
      .map(
        (r) =>
          link(r.url, esc(source(r.host) + ' · ' + r.fullName) + i('link', 16), 'action') +
          '<small>' +
          esc(r.branch) +
          ' · ' +
          format(r.at) +
          '</small>',
      )
      .join('') +
    (p.locals.length ? '<h3>Sur ce Mac · ' + size(p.bytes) + '</h3>' : '') +
    p.locals
      .map(
        (l) =>
          (!p.remotes.length && l.remote ? link(l.remote, 'Remote non vérifié ' + i('link'), 'action') : '') +
          (l.partial ? 'Mesure partielle' : '') +
          l.trees.map((path) => button('copy:' + path, esc(path) + i('copy', 16), 'path')).join(''),
      )
      .join('') +
    (p.remotes.length
      ? '<h3>Intégration continue</h3>' +
        (p.ci.length > 100 ? '<small>100 contrôles affichés, échecs en premier</small>' : '') +
        p.ci
          .toSorted((a, b) => Number(b.state === 'fail') - Number(a.state === 'fail'))
          .slice(0, 100)
          .map(
            (c) =>
              '<div class="check">' +
              status(c) +
              '<span>' +
              esc([source(c.host), c.name, c.n ? '#' + c.n : c.branch].filter(Boolean).join(' · ')) +
              '</span></div>',
          )
          .join('') +
        '<h3>Pull requests · ' +
        (p.missing ? 'Données partielles' : p.prs.length) +
        '</h3>' +
        p.prs
          .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))
          .slice(0, 100)
          .map((pr) => pullRow({ p, pr }))
          .join('') +
        (p.prs.length > 100 ? button('allprs:' + p.id, 'Toutes les PR de ce projet', 'action') : '')
      : '')
  if (!detail.open) detail.showModal()
  detail.scrollTop = 0
}
function search() {
  const term = fold($('#query').value.trim())
  matches = projects
    .filter((p) =>
      fold(
        [
          title(p),
          p.name,
          description(p),
          p.description,
          ...p.tech,
          ...p.locals.flatMap((l) => l.trees),
          ...p.remotes.map((r) => r.fullName),
        ].join(' '),
      ).includes(term),
    )
    .sort((a, b) => Number(fold(title(b)).startsWith(term)) - Number(fold(title(a)).startsWith(term)))
  cursor = 0
  $('#found').textContent = matches.length + ' résultat' + (matches.length === 1 ? '' : 's')
  $('#matches').innerHTML =
    matches
      .map(
        (p, j) =>
          `<div id="opt${j}" role="option" data-act="project:${esc(p.id)}">${logo(p)}<div>${esc(title(p))}<small>${esc(p.remotes[0]?.fullName || p.locals[0]?.path)}</small></div></div>`,
      )
      .join('') || empty('Aucun projet trouvé. Essaie un autre nom.')
  highlight()
}
function highlight() {
  $('#matches [aria-selected=true]')?.removeAttribute('aria-selected')
  const el = $('#opt' + cursor)
  if (el) {
    el.setAttribute('aria-selected', 'true')
    el.scrollIntoView({ block: 'nearest' })
    $('#query').setAttribute('aria-activedescendant', el.id)
  } else $('#query').removeAttribute('aria-activedescendant')
}
$('#query').oninput = search
function openSearch() {
  document.body.classList.remove('menu')
  if (detail.open) detail.close()
  finder.showModal()
  $('#query').value = ''
  search()
  $('#query').focus()
}
document.addEventListener('keydown', (e) => {
  if ((e.key === '/' && !finder.open) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    openSearch()
  } else if (e.key === 'Escape' && document.body.classList.contains('menu')) {
    document.body.classList.remove('menu')
    $('#burger').focus()
  } else if (finder.open && e.target === $('#query') && matches.length) {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
      highlight()
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      finder.close()
      show(matches[cursor])
    }
  }
})
document.addEventListener('change', (e) => {
  if (e.target.dataset.key) {
    filters[e.target.dataset.key] = e.target.value
    if (view === 'archive' && filters.state !== 'archive') view = 'folder'
    render()
  }
})
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'),
    row = e.target.closest('[data-id]')
  if (e.target.tagName === 'DIALOG') {
    const box = e.target.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      e.target.close()
  }
  if (!b && row && !e.target.closest('a')) return show(projects.find((p) => p.id === row.dataset.id))
  if (!b) return
  const [action, ...parts] = b.dataset.act.split(':'),
    v = parts.join(':')
  document.body.classList.toggle('menu', action === 'menu')
  if (action === 'menu') $('#rail .search').focus()
  if (action === 'closeMenu') $('#burger').focus()
  if (action === 'search') return openSearch()
  if (action === 'close') return b.closest('dialog').close()
  if (action === 'copy') {
    try {
      await navigator.clipboard.writeText(v)
      b.textContent = 'Copié'
    } catch {
      b.textContent = v
    }
    return
  }
  if (action === 'allprs') {
    detail.close()
    view = 'pr'
    filters = { project: v }
    limit = 100
    window.scrollTo(0, 0)
  }
  if (action === 'project') {
    const p = data.projects.find((p) => p.id === v)
    finder.close()
    if (p) show(p)
    return
  }
  if (action === 'refresh') {
    if (!data.busy) return update(true)
    return
  }
  if (['menu', 'closeMenu'].includes(action)) return
  if (action === 'yes' || action === 'no') {
    decisions[v] = action
    localStorage.setItem('candidates', JSON.stringify(decisions))
  }
  if (action === 'view' || action === 'source') {
    if (innerWidth <= 960) $('#content').focus()
    view = action === 'source' ? 'folder' : v
    filters =
      action === 'source'
        ? { host: v }
        : view === 'archive'
          ? { state: 'archive' }
          : view === 'pr'
            ? { mine: true }
            : view === 'ci'
              ? { ci: 'fail' }
              : {}
    limit = 100
    window.scrollTo(0, 0)
  }
  if (action === 'reset') {
    filters = {}
    if (['archive', 'ci'].includes(view)) view = 'folder'
  }
  if (action === 'more') limit += 100
  if (action === 'mine') filters.mine = !filters.mine
  render()
})
let timer
async function update(force = false) {
  clearTimeout(timer)
  try {
    if (force) await fetch('/refresh', { method: 'POST' })
    const next = await (await fetch('/data')).json()
    data = next
    if (!detail.open && !finder.open && !document.activeElement.matches('select')) render()
  } catch {
    $('#message').textContent = 'Connexion locale interrompue. Nouvelle tentative automatique.'
  }
  timer = setTimeout(
    () => {
      if (!document.hidden) update()
    },
    data.busy ? 6000 : 60000,
  )
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) update()
})
update()
