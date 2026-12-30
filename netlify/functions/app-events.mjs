import { add, dayInChicago, openStore, PAGES, PLACES, STORES } from '../lib/counts.mjs'

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|axios|node-fetch|go-http|java\/|scan|monitor|facebookexternalhit/i
const reply = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

export function readEvent(body) {
  const { type, page, store, place, first, ref } = body ?? {}
  if (!PAGES.includes(page)) return null
  if (type === 'view') {
    const source = typeof ref === 'string' && /^[a-z0-9.-]{3,80}$/i.test(ref) ? ref.toLowerCase().replace(/^www\./, '') : 'direct or unknown'
    return ['view', page, source]
  }
  if (type === 'click' && STORES.includes(store) && PLACES.includes(place)) {
    return ['click', page, store, place, first === true ? 'first' : 'repeat']
  }
  return null
}

export default async (req, context) => {
  if (req.method !== 'POST') return reply(405)
  const origin = req.headers.get('origin')
  let sameSite = false
  try { sameSite = new URL(origin).host === new URL(req.url).host } catch {}
  if (!sameSite) return reply(403)
  if (BOT.test(req.headers.get('user-agent') ?? 'bot')) return reply(204)
  const text = await req.text()
  if (text.length > 500) return reply(413)
  let event = null
  try { event = readEvent(JSON.parse(text)) } catch {}
  if (!event) return reply(400)
  await add(openStore(req, context), dayInChicago(), event)
  return reply(204)
}

export const config = { path: '/api/app-events', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
