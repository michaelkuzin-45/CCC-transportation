;(() => {
  const $ = (id) => document.getElementById(id)
  const NAMES = { logitrack_page_hero: 'LogiTrack page, top', logitrack_page_bottom: 'LogiTrack page, bottom', logitrack_section: 'Homepage section, top', logitrack_section_bottom: 'Homepage section, bottom', logitrack_footer: 'Footer', logitrack_mobile_bar: 'Phone bar' }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date())
  $('to').value = today
  $('from').value = new Date(Date.parse(today) - 29 * 864e5).toISOString().slice(0, 10)
  $('which').hidden = /(^|\.)ccc-transport\.com$/.test(location.hostname)
  let data = null

  const rate = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : 'No views')
  const table = (title, head, rows) => {
    const box = document.createElement('section'), h = document.createElement('h2'), wrap = document.createElement('div'), t = document.createElement('table')
    h.textContent = title; wrap.className = 'scroll'
    const line = (cells, tag) => { const tr = document.createElement('tr'); cells.forEach((c) => { const el = document.createElement(tag); el.textContent = c; if (tag === 'th') el.scope = 'col'; tr.append(el) }); return tr }
    const a = document.createElement('thead'), b = document.createElement('tbody')
    a.append(line(head, 'th')); b.append(...rows.map((r) => line(r, 'td'))); t.append(a, b); wrap.append(t); box.append(h, wrap)
    return box
  }

  const summary = (days, page) => {
    const zero = () => ({ views: 0, apple: 0, google: 0, converted: 0 })
    const total = zero(), places = {}, refs = {}, daily = []
    for (const [day, counts] of Object.entries(days)) {
      const d = zero()
      for (const [key, n] of Object.entries(counts)) {
        const [kind, p, x, y] = key.split('|')
        if (page !== '*' && p !== page) continue
        if (kind === 'view') d.views += n
        if (kind === 'converted') d.converted += n
        if (kind === 'ref') refs[x] = (refs[x] || 0) + n
        if (kind === 'click') { d[x] += n; places[y] ||= { apple: 0, google: 0 }; places[y][x] += n }
      }
      for (const k in total) total[k] += d[k]
      daily.push([day, d])
    }
    return { total, places, refs, daily }
  }

  const draw = () => {
    if (!data) return
    const { total: t, places, refs, daily } = summary(data.days, $('page').value)
    $('out').replaceChildren()
    if (!daily.length) { $('status').textContent = 'Nothing was recorded between these dates.'; return }
    $('status').textContent = `${daily.length} day${daily.length > 1 ? 's' : ''} with activity, ${data.from} to ${data.to}.`
    const note = document.createElement('p')
    note.className = 'note'
    note.textContent = 'Conversion rate is the share of page views with at least one store click. A click means someone left for the store. It does not mean the app was installed.'
    $('out').append(
      table('Totals', ['Page views', 'App Store clicks', 'Google Play clicks', 'All clicks', 'Conversion rate'], [[t.views, t.apple, t.google, t.apple + t.google, rate(t.converted, t.views)]]),
      note,
      table('Clicks by button', ['Button', 'App Store', 'Google Play', 'Total'], Object.entries(places).sort((a, b) => b[1].apple + b[1].google - a[1].apple - a[1].google).map(([p, c]) => [NAMES[p] || p, c.apple, c.google, c.apple + c.google])),
      table('Where page views came from', ['Website', 'Page views'], Object.entries(refs).sort((a, b) => b[1] - a[1])),
      table('By day', ['Day', 'Page views', 'App Store', 'Google Play', 'Conversion rate'], daily.reverse().map(([d, c]) => [d, c.views, c.apple, c.google, rate(c.converted, c.views)])),
    )
  }

  $('page').addEventListener('change', draw)
  $('f').addEventListener('submit', async (e) => {
    e.preventDefault()
    const s = $('status'); delete s.dataset.error; s.textContent = 'Loading the report…'; $('out').replaceChildren(); data = null
    try {
      const r = await fetch(`/api/app-report?from=${$('from').value}&to=${$('to').value}`, { headers: { Authorization: 'Bearer ' + $('key').value } })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error || 'The report could not be loaded. Try again in a minute.')
      data = body; draw()
    } catch (err) { s.dataset.error = ''; s.textContent = err.message }
  })
})()
