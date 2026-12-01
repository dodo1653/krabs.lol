// feat. app: charts, artists, new releases, track and artist pages, the release form, the live tape and the now-playing
// bar. Reads /api/feed when it exists; until there are real releases it shows clearly labelled preview data.
import { data } from './data.js'

const $ = (s, r = document) => r.querySelector(s), C = window.FEAT || {}
const fmt = (n) => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n)
const pct = (n) => `<span class="num ${n >= 0 ? 'up' : 'down'}">${n >= 0 ? '+' : ''}${n.toFixed(1)}%</span>`
const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd' }
const status = (t) => t.curve >= 100 ? '<span class="tag plat">Platinum</span>' : t.curve >= 50 ? '<span class="tag gold">Gold</span>' : `<span class="tag">${Math.round(t.curve)}% to Gold</span>`
const route = (t) => { const a = D.artist(t.artist); return `<span class="route"><span class="n"><i style="background:linear-gradient(135deg,#9945ff,#14f195)"></i>SOL</span><span class="sep">→</span><span class="n"><i style="background-image:url('${a.img}')"></i>$${a.sym}</span><span class="sep">→</span><span class="n"><i style="background-image:url('${t.cover}')"></i>$${t.sym}</span></span>` }
const toast = (m) => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800) }
let D = null

function go(path, push = true) { if (push) history.pushState({}, '', path); render() }
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/app"], [data-go]'); if (!a) return
  e.preventDefault(); go(a.dataset.go || a.getAttribute('href'))
})
addEventListener('popstate', () => render())
addEventListener('keydown', (e) => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); $('#q').focus() } })

const row = (t, i) => { const a = D.artist(t.artist); return `<div class="ct" data-go="/app/t/${t.id}"><span class="rk">${i + 1}</span>
  <div class="tr"><i class="cv" style="background-image:url('${t.cover}')"></i><div class="tt"><b>${t.title} <span style="font-weight:600;color:var(--ink2)">(feat. ${a.sym})</span></b><span>$${t.sym} · ${ago(t.created)} ago</span></div></div>
  <a class="ar" href="/app/a/${a.sym}"><i style="background-image:url('${a.img}')"></i>$${a.sym}</a>
  <span class="num">${t.plays24.toLocaleString()}</span><span class="num">${fmt(t.mc)}</span>${pct(t.ch24)}<span>${status(t)}<div class="bar2"><i style="width:${Math.min(100, t.curve)}%"></i></div></span></div>` }
const head = `<div class="ct h"><span>#</span><span>Track</span><span>Featuring</span><span>Plays 24h</span><span>Market cap</span><span>24h</span><span>Status</span></div>`
const feedItem = (p) => { const t = D.track(p.track), a = D.artist(t.artist); return `<div class="it"><i class="cv" style="background-image:url('${t.cover}')"></i><div>
  ${p.kind === 'new' ? `<span class="k new">Release</span><b>${t.title} (feat. ${a.sym})</b> came out` : p.kind === 'burn' ? `<span class="k burn">Royalty</span>${p.tok.toLocaleString()} $${a.sym} bought and burned` : `<span class="k ${p.kind}">${p.kind === 'buy' ? 'Play' : 'Sell'}</span><b>${p.sol} SOL</b> ${p.kind === 'buy' ? 'into' : 'out of'} <b>$${t.sym}</b>`}
  <small>${p.kind === 'buy' ? `SOL → ${a.sym} → ${t.sym} · ` : ''}${ago(p.t)} ago</small></div></div>` }
const activity = () => `<aside class="side"><h4><i></i>Live plays</h4><div class="feed">${D.plays.slice(0, 24).map(feedItem).join('')}</div></aside>`
const prevNote = () => D.preview ? `<p class="prev"><i></i>Preview: sample tracks until the first real releases. Artists and their market caps are real.</p>` : ''

const views = {
  home() {
    const top = D.tracks.slice().sort((a, b) => b.plays24 - a.plays24), f = top[0], fa = D.artist(f.artist)
    return `${prevNote()}<section class="lead">
      <div class="feature"><div class="vin"></div><div class="cv" style="background-image:url('${f.cover}')"></div><small>Number one this week</small>
        <h2>${f.title}<span>feat. ${fa.name} ($${fa.sym})</span></h2><p>${f.plays24.toLocaleString()} plays in 24 hours. Every play bought $${fa.sym} first.</p>
        <div class="row"><a class="btn w" href="/app/t/${f.id}">Open track</a><a class="btn g" href="/app/release">Release your own</a></div></div>
      <div class="stats">
        <div class="stat"><span>Tracks released</span><b>${D.tracks.length}</b><em>Every one paired with the coin it features</em></div>
        <div class="stat"><span>Artists featured</span><b>${new Set(D.tracks.map((t) => t.artist)).size}</b><em>Any Solana coin can be one</em></div>
        <div class="stat"><span>Bought for artists, 24h</span><b>${D.totals.artistSol} SOL</b><em>Every play buys the artist first</em></div>
        <div class="stat"><span>Royalties burned, 24h</span><b>${fmt(D.totals.burnUsd)}</b><em>30% of every track's fees</em></div>
      </div></section>
      <div class="cols"><div>
        <section class="sec"><div class="sh"><h3>Top tracks</h3><p>By plays in the last 24 hours. A play is a buy.</p><a href="/app/new">New releases →</a></div><div class="chart">${head}${top.slice(0, 10).map(row).join('')}</div></section>
        <section class="sec"><div class="sh"><h3>Top artists</h3><p>The coins featured most.</p><a href="/app/artists">All artists →</a></div><div class="artists">${D.artists.slice(0, 6).map(art).join('')}</div></section>
      </div>${activity()}</div>`
  },
  artists() { return `${prevNote()}<div class="sh"><h3>Artists</h3><p>Any Solana coin can be featured. Every play of a track buys its artist first.</p></div><div class="artists">${D.artists.map(art).join('')}</div>` },
  new() {
    const nw = D.tracks.slice().sort((a, b) => b.created - a.created)
    return `${prevNote()}<div class="sh"><h3>New releases</h3><p>Newest first.</p></div><div class="grid">${nw.map(rel).join('')}</div>`
  },
  track(id) {
    const t = D.track(id); if (!t) return notFound()
    const a = D.artist(t.artist)
    return `${prevNote()}<div class="thead"><i class="big" style="background-image:url('${t.cover}')"></i><div><small>Track</small><h1>${t.title} <span>(feat. $${a.sym})</span></h1>
      <div class="meta"><span>$${t.sym}</span><span>Market cap <b>${fmt(t.mc)}</b></span><span>24h ${pct(t.ch24)}</span><span><b>${t.plays24.toLocaleString()}</b> plays today</span><span>Released ${ago(t.created)} ago</span></div></div></div>
      <div class="page"><div>
        <div class="box"><h5>Price</h5><div class="chartbox"><canvas id="cv"></canvas></div></div>
        <div class="box" style="margin-top:16px"><h5>Every play goes through</h5>${route(t)}<p class="fine">Buying $${t.sym} with SOL buys $${a.sym} first, then $${t.sym}, in one transaction.</p></div>
        <section class="sec"><div class="sh"><h3>Recent plays</h3></div><div class="box" style="padding:0">${D.plays.filter((p) => p.track === t.id).slice(0, 10).map(feedItem).join('') || '<p class="fine" style="padding:16px">No plays yet.</p>'}</div></section>
      </div><div>
        <div class="box trade"><div class="seg"><button class="on" data-side="buy">Buy</button><button data-side="sell">Sell</button></div>
          <label class="amt"><input id="amt" inputmode="decimal" value="0.1"><b>SOL</b></label>
          <div class="chips">${[0.05, 0.1, 0.5, 1].map((v) => `<button data-v="${v}">${v}</button>`).join('')}</div>
          <button class="btn hot full" id="tradeGo">${D.preview ? 'Trading opens at launch' : 'Buy $' + t.sym}</button><p class="fine">Pays $${a.sym}'s price on the way in.</p></div>
        <div class="box" style="margin-top:16px"><h5>Royalties</h5><dl class="kv"><dt>To the creator</dt><dd>${C.SPLIT?.creator ?? 50}%</dd><dt>Buys $${a.sym} and burns it</dt><dd>${C.SPLIT?.artistBurn ?? 30}%</dd><dt>Buys $KRABS</dt><dd>${C.SPLIT?.feat ?? 20}%</dd></dl><p class="fine">Written into the coin at launch. Nobody can change it.</p></div>
        <div class="box" style="margin-top:16px"><h5>Status</h5>${status(t)}<div class="bar2" style="margin-top:12px"><i style="width:${Math.min(100, t.curve)}%"></i></div><p class="fine">Gold at 50% of the bonding curve, Platinum when it graduates.</p></div>
      </div></div>`
  },
  artist(sym) {
    const a = D.artists.find((x) => x.sym.toLowerCase() === String(sym).toLowerCase()); if (!a) return notFound()
    const ts = D.tracks.filter((t) => t.artist === a.sym).sort((x, y) => y.plays24 - x.plays24)
    return `${prevNote()}<div class="thead"><i class="big round" style="background-image:url('${a.img}')"></i><div><small>Artist</small><h1>$${a.sym}</h1>
      <div class="meta"><span>${a.name}</span><span>Market cap <b>${fmt(a.mc)}</b></span><span>Featured on <b>${ts.length}</b> tracks</span><span class="mono">${a.mint.slice(0, 4)}…${a.mint.slice(-4)}</span></div>
      <div style="margin-top:16px;display:flex;gap:10px"><a class="btn hot" href="/app/release?artist=${a.sym}">Feature $${a.sym}</a><a class="btn" href="https://dexscreener.com/solana/${a.mint}" target="_blank" rel="noopener">View chart</a></div></div></div>
      <section class="sec"><div class="sh"><h3>Tracks featuring $${a.sym}</h3><p>Every play of these buys $${a.sym} first.</p></div>${ts.length ? `<div class="chart">${head}${ts.map(row).join('')}</div>` : '<div class="box"><p class="fine">No tracks feature this coin yet. Be the first.</p></div>'}</section>`
  },
  release() {
    const pick = new URLSearchParams(location.search).get('artist') || 'WIF', a = D.artists.find((x) => x.sym === pick) || D.artists[0]
    return `<div class="release"><div>
      <h1>Release a track</h1><p class="lede">Your coin launches on Meteora featuring the coin you pick. It trades against that coin, so every play of yours buys it first.</p>
      <div class="fld"><span>Featuring</span><div class="pickart"><div class="chosen" id="chosen" data-sym="${a.sym}"><i style="background-image:url('${a.img}')"></i><div><b>$${a.sym}</b><br><span>${a.name} · ${fmt(a.mc)}</span></div><em>Change</em></div><div class="pop" id="pop" hidden><input id="pq" placeholder="Search artists or paste a CA"><div id="plist"></div></div></div></div>
      <label class="drop" for="file"><i id="cvp">+</i><div><b>Cover art</b><p>Square image, under 2 MB. It's your coin's picture.</p></div></label><input type="file" id="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
      <div class="two"><label class="fld"><span>Track title</span><input id="title" maxlength="28" placeholder="Good Morning"></label><label class="fld"><span>Ticker</span><input id="sym" maxlength="10" placeholder="GM"></label></div>
      <label class="fld"><span>About the track</span><textarea id="desc" maxlength="280" placeholder="Optional"></textarea></label>
      <div class="two"><label class="fld"><span>X link</span><input id="x" placeholder="Optional"></label><label class="fld"><span>Your first play</span><span class="amt" style="height:50px"><input id="buy" inputmode="decimal" value="0"><b>SOL</b></span></label></div>
      <div class="rules"><div class="rh"><b>Rules</b><span>Written into the coin when it launches. They can never be changed.</span></div><label class="rl"><input type="checkbox" id="rSnipe" checked><i></i><div><b>Anti-snipe fee</b><span>The fee starts at 50% and falls to 1% over 2 minutes, so bots that buy in the first seconds pay for it.</span></div></label><label class="rl"><input type="checkbox" checked disabled><i></i><div><b>Locked liquidity</b><span>When the curve fills, the coin moves to a Meteora pool and its liquidity is locked for good.</span></div></label><div class="soon-h">Coming with the krabs rules program</div><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>No KOLs <em>Soon</em></b><span>Wallets tracked on Axiom, GMGN and Kolscan can not buy until it graduates.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>Dev lock <em>Soon</em></b><span>The creator can not sell until it graduates.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>Max bag <em>Soon</em></b><span>No wallet holds more than 1 to 5% of the supply.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>Slow start <em>Soon</em></b><span>A tighter max bag for the first minutes.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>No transfers <em>Soon</em></b><span>Bought and sold only. No splitting bags across wallets.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>Holders only <em>Soon</em></b><span>Only holders of a coin you choose can buy.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>Diamond hands <em>Soon</em></b><span>Nobody can sell for the first minutes after launch.</span></div></label><label class="rl soon"><input type="checkbox" disabled><i></i><div><b>New shell <em>Soon</em></b><span>Release from a fresh wallet funded through Privacy Rings.</span></div></label></div><button class="btn hot full" id="go">Release</button><p class="note" id="rnote"></p><p class="note" id="note">No release fee. You pay Solana network costs and Meteora rent, about 0.03 SOL.</p>
    </div><aside class="preview"><div class="pv"><div class="cvbig" id="pvcv"><span class="ft"><i id="pvai" style="background-image:url('${a.img}')"></i><span id="pvas">feat. $${a.sym}</span></span></div>
      <div class="in"><h3 id="pvt">Your track <span>(feat. $${a.sym})</span></h3><div style="margin:12px 0 4px" id="pvr"></div>
      <dl class="kv"><dt>Royalties to you</dt><dd>${C.SPLIT?.creator ?? 50}%</dd><dt>Buys the artist and burns it</dt><dd>${C.SPLIT?.artistBurn ?? 30}%</dd><dt>Buys $KRABS</dt><dd>${C.SPLIT?.feat ?? 20}%</dd></dl></div></div></aside></div>`
  },
}
const art = (a) => `<div class="art" data-go="/app/a/${a.sym}"><i style="background-image:url('${a.img}')"></i><b>$${a.sym}</b><span>${fmt(a.mc)} · on ${D.tracks.filter((t) => t.artist === a.sym).length} tracks</span></div>`
const rel = (t) => { const a = D.artist(t.artist); return `<div class="rel" data-go="/app/t/${t.id}"><div class="art2" style="background-image:url('${t.cover}')"><span class="ft"><i style="background-image:url('${a.img}')"></i>feat. $${a.sym}</span></div><b>${t.title}</b><span>$${t.sym} · ${fmt(t.mc)} · ${ago(t.created)} ago</span></div>` }
const notFound = () => `<div class="box"><p>That page doesn't exist. <a href="/app">Back to the charts</a></p></div>`

function render() {
  const p = location.pathname.replace(/\/+$/, '').split('/').slice(2)
  const [r, id] = p.length ? p : ['home']
  const v = r === 't' ? views.track(id) : r === 'a' ? views.artist(id) : (views[r] || views.home)()
  $('#view').innerHTML = v; scrollTo(0, 0)
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === (r === 't' || r === 'a' ? '' : r) || (r === 'home' && a.dataset.r === 'home') || (!p.length && a.dataset.r === 'home')))
  document.title = 'krabs — ' + ({ home: 'Charts', artists: 'Artists', new: 'New releases', release: 'Release a track', t: D.track(id)?.title || 'Track', a: '$' + id }[r] || 'Charts')
  if (r === 't') drawChart(D.track(id)), bindTrade()
  if (r === 'release') bindRelease()
}
function drawChart(t) {
  const cv = $('#cv'); if (!cv || !t) return
  const b = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = b.width * dpr; cv.height = b.height * dpr
  const g = cv.getContext('2d'); g.scale(dpr, dpr)
  const s = t.series, mn = Math.min(...s), mx = Math.max(...s), W = b.width, H = b.height, px = (i) => i / (s.length - 1) * W, py = (v) => H - 14 - (v - mn) / (mx - mn || 1) * (H - 30)
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, H * i / 4); g.lineTo(W, H * i / 4); g.stroke() }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,61,94,.22)'); gr.addColorStop(1, 'rgba(255,61,94,0)')
  g.beginPath(); s.forEach((v, i) => i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v))); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = gr; g.fill()
  const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, '#ff7a3c'); lg.addColorStop(.6, '#e5482b'); lg.addColorStop(1, '#a8210f')
  g.beginPath(); s.forEach((v, i) => i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v))); g.strokeStyle = lg; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke()
}
function bindTrade() {
  document.querySelectorAll('.seg button').forEach((b) => b.onclick = () => { document.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)) })
  document.querySelectorAll('.chips button').forEach((b) => b.onclick = () => ($('#amt').value = b.dataset.v))
  $('#tradeGo').onclick = () => toast(D.preview ? 'Trading opens when the first releases go live.' : 'Connect a wallet to buy.')
}
function bindRelease() {
  const chosen = $('#chosen'), pop = $('#pop')
  let artist = D.artists.find((a) => a.sym === chosen.dataset.sym)
  const upd = () => {
    const title = $('#title').value.trim() || 'Your track', sym = ($('#sym').value.trim() || 'TRACK').toUpperCase()
    $('#pvt').innerHTML = `${title} <span>(feat. $${artist.sym})</span>`; $('#pvas').textContent = 'feat. $' + artist.sym; $('#pvai').style.backgroundImage = `url('${artist.img}')`
    $('#pvr').innerHTML = route({ artist: artist.sym, sym, cover: $('#pvcv').dataset.img || '' })
  }
  const list = (q = '') => {
    const raw = q.trim(); q = q.toLowerCase(); $('#plist').innerHTML = D.artists.filter((a) => !q || (a.sym + a.name + a.mint).toLowerCase().includes(q)).map((a) => `<a data-sym="${a.sym}"><i style="background-image:url('${a.img}')"></i>$${a.sym}<span>${fmt(a.mc)}</span></a>`).join('') || '<p class="fine" style="padding:8px 10px">Paste the coin’s CA to feature it.</p>'
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw) && !D.artists.some((a) => a.mint === raw)) $('#plist').insertAdjacentHTML('afterbegin', `<a data-ca="${raw}"><i></i><div><b>Use this CA</b><br><span class="mono">${raw.slice(0, 6)}…${raw.slice(-6)}</span></div></a>`)
    $('#plist').querySelectorAll('a[data-ca]').forEach((x) => x.onclick = () => { const ca = x.dataset.ca; artist = { sym: ca.slice(0, 4).toUpperCase(), name: 'Any coin', mint: ca, img: '', mc: 0 }; chosen.dataset.sym = ''; chosen.dataset.mint = ca; chosen.innerHTML = `<i></i><div><b>${ca.slice(0, 6)}…${ca.slice(-6)}</b><br><span>Pasted CA</span></div><em>Change</em>`; pop.hidden = true; upd() })
    $('#plist').querySelectorAll('a[data-sym]').forEach((x) => x.onclick = () => { artist = D.artists.find((a) => a.sym === x.dataset.sym); chosen.dataset.mint = artist.mint; chosen.dataset.sym = artist.sym; chosen.innerHTML = `<i style="background-image:url('${artist.img}')"></i><div><b>$${artist.sym}</b><br><span>${artist.name} · ${fmt(artist.mc)}</span></div><em>Change</em>`; pop.hidden = true; upd() })
  }
  chosen.onclick = () => { pop.hidden = !pop.hidden; list(); $('#pq').focus() }
  $('#pq').oninput = (e) => list(e.target.value)
  $('#title').oninput = () => { if (!$('#sym').dataset.touched) $('#sym').value = $('#title').value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 10); upd() }
  $('#sym').oninput = () => { $('#sym').dataset.touched = 1; $('#sym').value = $('#sym').value.replace(/[^a-z0-9]/gi, '').toUpperCase(); upd() }
  $('#file').onchange = () => { const f = $('#file').files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('#pvcv').style.backgroundImage = `url('${r.result}')`; $('#pvcv').dataset.img = r.result; $('#cvp').style.backgroundImage = `url('${r.result}')`; $('#cvp').textContent = ''; upd() }; r.readAsDataURL(f) }
  upd()
}
function tape() {
  $('#tapeIn').innerHTML = D.plays.slice(0, 30).map((p) => { const t = D.track(p.track), a = D.artist(t.artist); return p.kind === 'burn' ? `<span><img src="${a.img}" alt=""><i>Royalty:</i> <b>${p.tok.toLocaleString()} $${a.sym}</b> bought and burned</span>` : p.kind === 'new' ? `<span><img src="${t.cover}" alt=""><em>New release</em> <b>${t.title} (feat. ${a.sym})</b></span>` : `<span><img src="${t.cover}" alt=""><b>${p.sol} SOL</b> ${p.kind === 'buy' ? 'played' : 'sold'} <b>$${t.sym}</b> <i>SOL → ${a.sym} → ${t.sym}</i></span>` }).join('')
}
function nowPlaying() {
  const p = D.plays.find((x) => x.kind === 'buy'), t = D.track(p.track), a = D.artist(t.artist)
  $('#np').innerHTML = `<div class="l"><i class="cv" style="background-image:url('${t.cover}')"></i><div><b>${t.title} (feat. ${a.sym})</b><span>Last play · ${p.sol} SOL · ${ago(p.t)} ago</span></div></div>
    <div class="c"><div class="pl"><button aria-label="Previous" data-go="/app/t/${D.tracks[(D.tracks.indexOf(t) + D.tracks.length - 1) % D.tracks.length].id}"><svg viewBox="0 0 20 20"><path d="M15 4v12L6.5 10zM5 4v12" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
      <button class="main" aria-label="Open track" data-go="/app/t/${t.id}"><svg viewBox="0 0 20 20"><path d="M6 4v12l10-6z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
      <button aria-label="Next" data-go="/app/t/${D.tracks[(D.tracks.indexOf(t) + 1) % D.tracks.length].id}"><svg viewBox="0 0 20 20"><path d="M5 4v12l8.5-6zM15 4v12" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button></div>
      <div class="pr"><span>${Math.round(t.curve)}%</span><i><em style="width:${Math.min(100, t.curve)}%"></em></i><span>Gold</span></div></div>
    <div class="r">${route(t)}</div>`
}
;(async () => {
  D = await data(); window.KRABS_D = D
  tape(); nowPlaying(); render()
  $('#q').onkeydown = (e) => { if (e.key !== 'Enter') return; const q = e.target.value.trim().toLowerCase(); const t = D.tracks.find((x) => (x.title + x.sym + x.id).toLowerCase().includes(q)); const a = D.artists.find((x) => (x.sym + x.name + x.mint).toLowerCase().includes(q)); if (t) go('/app/t/' + t.id); else if (a) go('/app/a/' + a.sym); else toast('Nothing on feat. matches that yet.') }
  $('#wallet').onclick = () => toast(D.preview ? 'Wallets connect when releases open.' : 'Open in a browser with Phantom or Solflare.')
})()
