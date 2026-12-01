// free-plan roster (Mistral and Granite in for DeepSeek and GLM), room for reasoning models to finish, a sturdier JSON reader
const fs = require('fs'), f = 'D:/cooks/krabs/tank/src/index.js'
let s = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, () => b) }
rep(`{ id: 'deepseek', name: 'Sidestep', maker: 'DeepSeek', model: '@cf/deepseek-ai/deepseek-v4.1-flash-1017', label: 'DeepSeek v4.1', style: 'contrarian, likes coins that dipped but kept buyers' },`,
  `{ id: 'mistral', name: 'Sidestep', maker: 'Mistral', model: '@cf/mistralai/mistral-small-3.1-24b-instruct', label: 'Mistral Small 3.1', style: 'contrarian, likes coins that dipped but kept buyers' },`)
rep(`{ id: 'glm', name: 'Shell', maker: 'Zhipu', model: '@cf/zai-org/glm-5.3', label: 'GLM-5.3', style: 'only buys coins with deep liquidity, holds winners longer' },`,
  `{ id: 'granite', name: 'Shell', maker: 'IBM', model: '@cf/ibm-granite/granite-4.0-h-micro', label: 'Granite 4.0', style: 'only buys coins with deep liquidity, holds winners longer' },`)
rep(`style: 'patient, waits for volume to confirm before buying' },`, `style: 'patient, waits for volume to confirm before buying', think: true },`)
rep(`style: 'spreads small bets across many coins' },`, `style: 'spreads small bets across many coins', think: true },`)
rep(`style: 'aggressive, sizes up when buys outnumber sells' },`, `style: 'aggressive, sizes up when buys outnumber sells', think: true },`)
const a = s.indexOf("      const r = await this.env.AI.run(cfg.model"), b = s.indexOf("    } catch (e) { out = null; raw = String(e.message || e) }")
if (a < 0 || b < 0) throw new Error('turn block not found')
s = s.slice(0, a) + `      const r = await this.env.AI.run(cfg.model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: cfg.think ? 2600 : 700, temperature: 0.4 })
      const msg = r?.choices?.[0]?.message
      raw = typeof r === 'string' ? r : (r.response ?? msg?.content ?? '') || ''
      if (typeof raw !== 'string') raw = JSON.stringify(raw)
      out = pickJSON(raw.replace(/<think>[\\s\\S]*?<\\/think>/g, '')) || pickJSON(String(msg?.reasoning || msg?.reasoning_content || ''))
      if (!out && !raw) raw = 'empty reply (' + (r?.choices?.[0]?.finish_reason || 'no reason') + ')'
` + s.slice(b)
rep('export default {', `// the last JSON object in a reply that has an actions list (models wrap it in prose, code fences or reasoning)
function pickJSON(t) {
  if (!t) return null
  for (let i = t.lastIndexOf('{'); i >= 0; i = i > 0 ? t.lastIndexOf('{', i - 1) : -1) {
    for (let j = t.lastIndexOf('}'); j > i; j = t.lastIndexOf('}', j - 1)) { try { const o = JSON.parse(t.slice(i, j + 1)); if (o && Array.isArray(o.actions)) return o } catch {} }
  }
  return null
}

export default {`)
fs.writeFileSync(f, s); console.log('ok')
