const fs = require('fs'), f = 'src/index.js'; let s = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 60)); s = s.replace(a, b) }
rep("return { cycle, brains: cost, operator: op, start: START_SOL, mode: 'paper',", "return { cycle, brains: cost, operator: op, rules: { ...RULES }, openPitches: this.sql.exec(\"SELECT COUNT(*) n FROM pitches WHERE status = 'open'\").one().n, start: START_SOL, mode: 'paper',")
rep("routes: ['/state', '/feed', '/equity'] })", "routes: ['/state', '/feed', '/equity', '/ops', '/costs', '/pitches', 'POST /pitch', '/asks', 'POST /ask', '/ballots', 'POST /vote', '/books', '/visitor?handle='] })")
rep("    if (u.pathname === '/probe' && req.method === 'POST') {", `    // moderation: remove everything a handle left in the town
    if (u.pathname === '/admin/forget' && req.method === 'POST') {
      if (!this.env.ADMIN || req.headers.get('authorization') !== 'Bearer ' + this.env.ADMIN) return json({ error: 'no' }, 403)
      const h = handleOf(u.searchParams.get('handle')); if (!h) return json({ error: 'handle' }, 400)
      const n = this.sql.exec('SELECT COUNT(*) n FROM pitches WHERE handle = ?', h).one().n + this.sql.exec('SELECT COUNT(*) n FROM asks WHERE handle = ?', h).one().n
      this.sql.exec('DELETE FROM pitches WHERE handle = ?', h); this.sql.exec('DELETE FROM asks WHERE handle = ?', h); this.sql.exec('DELETE FROM votes WHERE handle = ?', h)
      if (u.searchParams.get('ip')) { this.sql.exec('DELETE FROM pitches WHERE ip = ?', u.searchParams.get('ip')); this.sql.exec('DELETE FROM asks WHERE ip = ?', u.searchParams.get('ip')) }
      return json({ ok: true, removed: n })
    }
    if (u.pathname === '/probe' && req.method === 'POST') {`)
fs.writeFileSync(f, s); console.log('ok')
