import { getStore } from './blobs.mjs'

export const PAGES = ['/', '/about', '/services', '/gallery', '/faq', '/contact', '/quote', '/driver-application', '/logitrack']
export const STORES = ['apple', 'google']
export const PLACES = ['logitrack_page_hero', 'logitrack_page_bottom', 'logitrack_section', 'logitrack_section_bottom', 'logitrack_footer', 'logitrack_mobile_bar']

// Only the live deploy on the real domain uses the real numbers. Previews, branch deploys and every
// netlify.app address use a separate store, and so does anything unrecognised.
export const storeName = (req, context) =>
  context?.deploy?.context === 'production' && /^(www\.)?ccc-transport\.com$/.test(new URL(req.url).hostname) ? 'app-events' : 'app-events-preview'

export const openStore = (req, context) => getStore({ name: storeName(req, context), consistency: 'strong' })

export const dayInChicago = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

// Every event is its own small record, so two arriving together can never overwrite each other.
// What happened is written in the record's name, which lets a report count names without opening records.
export const add = (store, day, event) =>
  store.set(`${day}/${Buffer.from(event.join('|')).toString('base64url')}/${crypto.randomUUID()}`, '1')

export async function countDay(store, day) {
  const { blobs } = await store.list({ prefix: `${day}/` })
  const totals = {}
  const plus = (...name) => { const k = name.join('|'); totals[k] = (totals[k] ?? 0) + 1 }
  for (const { key } of blobs) {
    const [type, page, a, b, first] = Buffer.from(key.split('/')[1], 'base64url').toString().split('|')
    plus(...(type === 'view' ? ['view', page] : ['click', page, a, b]))
    if (type === 'view') plus('ref', page, a)
    if (first === 'first') plus('converted', page)
  }
  return totals
}
