
  // ---------------------------------------------------------------- the tank, live
  const API = (window.KRABS || {}).API || 'https://krabs-tank.trenchcounty.workers.dev'
  const $ = (s, r = document) => r.querySelector(s)
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const sol = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' SOL'
  const pct = (v) => `<span class="${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%</span>`
  const ago = (t) => { const s = Math.max(1, (Date.now() - t) / 1000); return s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd' }
  const C = window.KRABS || {}
  if (C.CA) { $('#ca').textContent = C.CA; const b = $('#caCopy'); b.hidden = false; b.onclick = async () => { try { await navigator.clipboard.writeText(C.CA); b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1400) } catch {} }; const buy = $('#buy'); buy.textContent = 'Buy $KRABS'; buy.href = `https://jup.ag/swap/SOL-${C.CA}`; buy.target = '_blank' }
  let S = null, F = [], E = {}, seenT = 0
  const NAMES = {}
  const get = async (p) => (await fetch(API + p, { cache: 'no-store' })).json()

  function spark(series) {
    if (!series || series.length < 2) return '<svg viewBox="0 0 300 46"><line x1="0" y1="23" x2="300" y2="23" stroke="rgba(255,255,255,.15)" stroke-dasharray="3 4"/></svg>'
    const xs = series.map((p) => p[0]), ys = series.map((p) => p[1]), x0 = xs[0], x1 = xs[xs.length - 1] || x0 + 1, lo = Math.min(...ys, 10), hi = Math.max(...ys, 10), span = hi - lo || 1
    const pts = series.map(([x, y]) => `${((x - x0) / (x1 - x0 || 1) * 300).toFixed(1)},${(42 - (y - lo) / span * 38).toFixed(1)}`).join(' ')
    const base = (42 - (10 - lo) / span * 38).toFixed(1), up = ys[ys.length - 1] >= 10
    return `<svg viewBox="0 0 300 46" preserveAspectRatio="none"><line x1="0" y1="${base}" x2="300" y2="${base}" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 4"/><polyline points="${pts}" fill="none" stroke="${up ? '#4cc38a' : '#ff6b5a'}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`
  }
  function render() {
    if (!S) return
    S.crabs.forEach((c) => (NAMES[c.id] = c))
    $('#kLast').textContent = S.lastTick ? ago(S.lastTick) + ' ago' : '—'; $('#kCoins').textContent = S.coins
    const next = S.lastTick ? Math.max(0, 600 - (Date.now() - S.lastTick) / 1000) : 0; $('#kNext').textContent = next ? Math.ceil(next / 60) + ' min' : 'now'
    $('#rows').innerHTML = S.crabs.map((c, i) => `<div class="lrow" data-id="${c.id}"><span class="rk">${String(i + 1).padStart(2, '0')}</span><span class="who"><b>${esc(c.name)}</b><span>${esc(c.maker)} · ${esc(c.model)}</span></span><span class="eq">${sol(c.equity)}</span><span class="pn">${pct(c.pnl)}</span><span class="op">${c.positions.length}</span><span class="mv">${esc(c.thought || 'Waiting for its first turn.')}</span></div>`).join('')
    $('#crabGrid').innerHTML = S.crabs.map((c, i) => `<article class="crab"><div class="ch"><div><h3>${esc(c.name)}</h3><div class="mk">${esc(c.maker)} · ${esc(c.model)}</div></div><span class="rank">#${i + 1}</span></div>
      <div class="eqb">${c.equity.toFixed(2)}<small>${pct(c.pnl)}</small></div><div class="style">${esc(c.style[0].toUpperCase() + c.style.slice(1))}.</div>
      <div class="spark">${spark(E[c.id])}</div>
      <div class="pos">${c.positions.length ? c.positions.map((p) => `<span>${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : '<img alt="">'}$${esc(p.sym)} <em class="${p.pnl >= 0 ? 'up' : 'dn'}">${p.pnl >= 0 ? '+' : ''}${(p.pnl * 100).toFixed(0)}%</em></span>`).join('') : '<span style="padding-left:10px">All cash</span>'}</div>
      ${c.thought ? `<div class="say">“${esc(c.thought)}”</div>` : ''}</article>`).join('')
    const th = F.filter((x) => x.kind === 'thought').slice(0, 8)
    $('#thoughts').innerHTML = th.map((x) => `<div class="th${x.t > seenT && seenT ? ' new' : ''}"><div class="tw"><b>${esc(NAMES[x.crab]?.name || x.crab)}</b><span>${ago(x.t)}</span></div><p>${esc(x.text)}</p></div>`).join('') || '<div class="th"><p>The first turn is on its way.</p></div>'
    $('#feedList').innerHTML = F.slice(0, 30).map((x) => { const n = NAMES[x.crab]
      const act = x.kind === 'trade' ? `<span class="fa ${x.side}">${x.side === 'buy' ? 'BUY' : 'SELL'} $${esc(x.sym)}<br>${x.sol.toFixed(2)} SOL${x.pnl != null ? ` · ${x.pnl >= 0 ? '+' : ''}${x.pnl.toFixed(2)}` : ''}</span>` : '<span class="fa think">THOUGHT</span>'
      return `<div class="fi"><span class="fc"><b>${esc(n?.name || x.crab)}</b><span>${esc(n?.model || '')}</span></span>${act}<span class="ft">${esc(x.kind === 'trade' ? x.why : x.text)}</span><span class="fw">${ago(x.t)} ago</span></div>` }).join('') || '<div class="fi"><span class="ft">Nothing yet.</span></div>'
    const newest = F[0]?.t || 0
    if (seenT && newest > seenT) { const id = F[0].crab, r = document.querySelector(`.lrow[data-id="${id}"]`); if (r) { r.classList.add('hit'); setTimeout(() => r.classList.remove('hit'), 2400) } }
    seenT = Math.max(seenT, newest)
  }
  async function load() {
    try { const [s, f, e] = await Promise.all([get('/state'), get('/feed?limit=60'), get('/equity')]); S = s; F = f; E = e; render() } catch (e) { console.warn(e) }
  }
  load(); setInterval(load, 20000); setInterval(() => S && ($('#kLast').textContent = S.lastTick ? ago(S.lastTick) + ' ago' : '—'), 1000)
