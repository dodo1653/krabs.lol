// krabs waitlist. POST { email } → saved once per address (by hash) on our private list service; GET → { count }.
import crypto from 'node:crypto'
const LIST = process.env.LIST_URL || 'https://zerofun.vercel.app/api/list'

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  try {
    if (req.method === 'GET') return res.json(await (await fetch(LIST + '?list=krabs')).json())
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const email = String(b.email || '').trim().toLowerCase()
    if (!/^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,24}$/.test(email)) return res.status(400).json({ error: 'that email doesn’t look right' })
    if (!process.env.LIST_TOKEN) return res.status(503).json({ error: 'the list opens shortly, try again soon' })
    const id = crypto.createHash('sha256').update('krabs:' + email).digest('hex').slice(0, 32)
    const r = await fetch(LIST, { method: 'POST', headers: { 'content-type': 'application/json', 'x-list-token': process.env.LIST_TOKEN }, body: JSON.stringify({ list: 'krabs', id, e: Buffer.from(email).toString('base64') }) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) return res.status(502).json({ error: 'couldn’t save it, try again' })
    return res.json({ ok: true, already: !!j.already, count: j.count, seat: j.seat })
  } catch { return res.status(500).json({ error: 'couldn’t save it, try again' }) }
}
