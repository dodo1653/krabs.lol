const fs = require('fs'), f = 'src/index.js'; let s = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 60)); s = s.replace(a, b) }
rep("return `${id} $${c.sym} pitched by @${p.handle}", "const held = bk.positions.findIndex((q) => q.mint === p.mint); return `${id} $${c.sym} pitched by @${p.handle}${held >= 0 ? ` (you already hold it as P${held + 1}; buying ${id} adds to it)` : ''}")
rep('answer each pitch in "replies" with one short plain sentence to the pitcher (take it or say why not).', 'answer each pitch in "replies" with one short plain sentence to the pitcher (take it or say why not). If you take a pitch you must also put a buy action with its K id in "actions"; your reply has to match what you do.')
rep("    // every pitch gets an answer on this turn: taken (with the size) or passed (with the crab's reason)", `    // words and deeds match: a reply that takes the pitch without a buy order gets a modest 10 % buy placed for it
    for (const k of pk) { const rp = String(out.replies?.[k.id] || ''); if (!k.took && /^\s*(take|taking|buy|buying|bought|in\b|yes|i'?ll take)/i.test(rp)) { const f = this.fill(cfg, 'buy', k.c, 10, \`Pitched by @\${k.p.handle}. \${rp.slice(0, 150)}\`); if (f) { k.took = f; done.push(f) } } }
    // every pitch gets an answer on this turn: taken (with the size) or passed (with the crab's reason)`)
fs.writeFileSync(f, s); console.log('ok')
