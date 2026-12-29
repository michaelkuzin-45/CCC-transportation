import { createHash, timingSafeEqual } from 'node:crypto'
import { countDay, openStore } from '../lib/counts.mjs'

const json = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())

export default async (req, context) => {
  const key = process.env.APP_REPORT_KEY
  if (!key || key.length < 16) return json(503, { error: 'APP_REPORT_KEY is not set for this site (16 characters or more).' })
  if (!same(req.headers.get('authorization') ?? '', `Bearer ${key}`)) return json(401, { error: 'That key is not right.' })

  const url = new URL(req.url)
  const from = url.searchParams.get('from'), to = url.searchParams.get('to')
  const valid = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') && !Number.isNaN(Date.parse(d))
  if (!valid(from) || !valid(to) || from > to) return json(400, { error: 'Choose a start date on or before the end date.' })

  const list = []
  for (let t = Date.parse(from); t <= Date.parse(to) && list.length <= 92; t += 864e5) list.push(new Date(t).toISOString().slice(0, 10))
  if (list.length > 92) return json(400, { error: 'Choose a range of 92 days or fewer.' })

  const store = openStore(req, context), days = {}
  for (let i = 0; i < list.length; i += 16) {
    const part = list.slice(i, i + 16)
    const totals = await Promise.all(part.map((day) => countDay(store, day)))
    part.forEach((day, n) => { if (Object.keys(totals[n]).length) days[day] = totals[n] })
  }
  return json(200, { from, to, days })
}

export const config = { path: '/api/app-report', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
