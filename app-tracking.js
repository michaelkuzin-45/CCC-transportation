// Counts page views and app store button clicks for this site only.
// No cookies, no visitor ID, nothing saved about the person. Staff can open any page
// with ?notrack=1 to leave their own browser out (?notrack=0 undoes it).
;(() => {
  const host = location.hostname
  if (!/(^|\.)ccc-transport\.com$|\.netlify\.app$|^localhost$/.test(host)) return
  try {
    const q = new URLSearchParams(location.search).get('notrack')
    if (q === '1') localStorage.setItem('ccc-notrack', '1')
    if (q === '0') localStorage.removeItem('ccc-notrack')
    if (localStorage.getItem('ccc-notrack')) return
  } catch {}
  if (navigator.webdriver) return

  const page = location.pathname.replace(/\/index\.html$|\.html$|\/$/, '') || '/'
  const send = (data) => {
    const body = JSON.stringify({ page, ...data })
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/app-events', new Blob([body], { type: 'application/json' }))) return
    } catch {}
    fetch('/api/app-events', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
  }

  let viewed = false, clicked = false, last = '', lastAt = 0
  const view = () => {
    if (viewed || document.visibilityState !== 'visible') return
    viewed = true
    let ref = ''
    try { const h = new URL(document.referrer).hostname; if (h !== host) ref = h } catch {}
    send({ type: 'view', ref })
  }
  view()
  document.addEventListener('visibilitychange', view)
  // Back or forward to a page the browser kept in memory is a new view
  addEventListener('pageshow', (e) => { if (e.persisted) { viewed = clicked = false; view() } })

  const click = (e) => {
    if (e.type === 'auxclick' && e.button !== 1) return
    const link = e.target.closest?.('a[data-app-store]')
    if (!link) return
    const { appStore: store, location: place } = link.dataset
    const key = store + place, now = Date.now()
    if (key === last && now - lastAt < 1000) return // a double click is one click
    last = key; lastAt = now
    view()
    send({ type: 'click', store, place, first: !clicked })
    clicked = true
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', click, true)
})()
