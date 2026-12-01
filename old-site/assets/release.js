// krabs release: the form's Release button launches the coin on Meteora, paired with the coin it features (window.MeteoraLaunch,
// assets/meteora.js). The krabs keeper is the fee wallet: it takes half of the trading fee that is not Meteora's and spends it
// on the featured coin (burned) and on $KRABS. The launching wallet keeps the other half. Nothing here holds keys.
(() => {
  const C = window.FEAT || {}, KEEPER = C.KEEPER, $ = (s) => document.querySelector(s)
  const prov = () => window.phantom?.solana || window.solflare || window.backpack || (window.solana?.connect ? window.solana : null)
  let owner = null, busy = false
  const say = (t, bad) => { const n = $('#rnote'); if (n) { n.textContent = t; n.style.color = bad ? '#f26d7e' : '' } }
  async function connect() {
    const p = prov(); if (!p) throw new Error('No Solana wallet found. Open this page with Phantom, Solflare or Backpack.')
    const r = await p.connect(); owner = (r?.publicKey || p.publicKey).toString()
    const w = $('#wallet'); if (w) w.textContent = owner.slice(0, 4) + '…' + owner.slice(-4)
    return owner
  }
  async function picture(f) {
    if (!f) return ''
    if (f.type === 'image/gif' && f.size < 1_000_000) return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f) })
    const bmp = await createImageBitmap(f), side = Math.min(bmp.width, bmp.height), cv = document.createElement('canvas'); cv.width = cv.height = 512
    cv.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 512, 512); return cv.toDataURL('image/jpeg', 0.9)
  }
  function artistMint() {
    const ch = $('#chosen'); if (ch?.dataset.mint) return ch.dataset.mint
    const D = window.KRABS_D, a = D?.artists?.find((x) => x.sym === ch?.dataset.sym); return a?.mint || ''
  }
  async function release(btn) {
    const A = window.MeteoraLaunch; if (!A) throw new Error('The launcher is still loading. Try again in a second.')
    const title = $('#title').value.trim(), sym = $('#sym').value.trim().toUpperCase(), file = $('#file').files[0], buy = +($('#buy').value || 0)
    if (!title) throw new Error('Give the track a title.')
    if (!/^[A-Z0-9]{2,10}$/.test(sym)) throw new Error('The ticker is 2 to 10 letters or numbers.')
    if (!file) throw new Error('Add the cover art. It is the coin\'s picture.')
    if (!(buy >= 0) || buy > 50) throw new Error('Your first play is 0 to 50 SOL.')
    const mint = artistMint(); if (!mint) throw new Error('Pick the coin your track features.')
    if (!owner) await connect()
    say('Reading the featured coin…'); const quote = await A.resolveQuote(mint)
    const image = await picture(file)
    const r = await A.launch({
      owner, name: `${title} (feat. ${quote.symbol.startsWith('$') ? quote.symbol : '$' + quote.symbol})`.slice(0, 32), symbol: sym, description: $('#desc').value.trim() || `${title}, featuring ${quote.symbol}. Released on krabs.lol`,
      image, twitter: $('#x').value.trim(), website: 'https://krabs.lol', quote, buySol: buy,
      feeWallet: KEEPER, feeShare: 50, leftover: KEEPER, feeBps: 100, antiSnipe: $('#rSnipe').checked, startAt: 30, graduateAt: 400,
    }, (t) => say(t[0].toUpperCase() + t.slice(1)))
    try { const k = 'krabs.releases', all = JSON.parse(localStorage.getItem(k) || '[]'); all.unshift({ mint: r.mint, pool: r.pool, title, sym, feat: quote.symbol, at: Date.now(), owner }); localStorage.setItem(k, JSON.stringify(all.slice(0, 50))) } catch {}
    say(''); btn.textContent = 'Released'
    $('#rnote').innerHTML = `Live. <a href="https://www.meteora.ag/dbc/${r.pool}" target="_blank" rel="noopener">Open on Meteora</a> · <a href="https://solscan.io/token/${r.mint}" target="_blank" rel="noopener">${r.mint.slice(0, 6)}…${r.mint.slice(-6)}</a>`
  }
  document.addEventListener('click', async (e) => {
    const w = e.target.closest('#wallet'); if (w) { e.stopImmediatePropagation(); try { await connect() } catch (x) { alert(x.message || x) } return }
    const btn = e.target.closest('#go'); if (!btn || busy) return
    e.stopImmediatePropagation(); busy = true; btn.disabled = true; const label = btn.textContent; btn.textContent = 'Releasing…'
    try { await release(btn) } catch (x) { say(String(x.message || x), true); btn.textContent = label } finally { busy = false; btn.disabled = false }
  }, true)
})()
