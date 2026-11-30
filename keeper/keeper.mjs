// krabs keeper. Every round (default 120 s), for every track released on krabs (the keeper is each one's fee claimer, so the tracks
// are found on chain: every Meteora config whose fee claimer is this wallet, then the pools under each):
//   1. claims the krabs share of the track's trading fees. Fees arrive in the track's artist (the coin it features).
//   2. burns 60 % of the artist it claimed, with a plain burn instruction
//   3. swaps the other 40 % into $KRABS through Jupiter, and keeps it
//   4. graduates the track if its curve is full (Meteora's own keeper only graduates SOL / USDC pairs)
// Everything is a plain on-chain transaction from the keeper's own wallet; every burn and buy is logged to receipts.jsonl.
//
//   node keeper.mjs [--once] [--dry]
//   env: KEEPER_KEY (default ./keeper-key.json), KRABS (the $KRABS mint), RPC (default publicnode), DISC_RPC (an RPC that allows
//        getProgramAccounts, default mainnet-beta), EVERY (seconds, default 120). --dry simulates and sends nothing; with SIM_AS=<address>
//        the round is simulated as that wallet.
// Run it from the launch-tech kit's folder so the packages resolve: node D:/cooks/krabs/keeper/keeper.mjs (NODE_PATH not needed:
// the imports below point into the kit's node_modules).
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire('D:/cooks/launch-tech/kit/package.json')
const { Connection, Keypair, PublicKey, Transaction, VersionedTransaction, ComputeBudgetProgram } = require('@solana/web3.js')
const { getAssociatedTokenAddressSync, createBurnCheckedInstruction } = require('@solana/spl-token')
const M = require('@meteora-ag/dynamic-bonding-curve-sdk'), BN = require('bn.js')

const arg = (f) => process.argv.includes(f), DRY = arg('--dry'), ONCE = arg('--once') || DRY
const RPC = process.env.RPC || 'https://solana-rpc.publicnode.com', EVERY = +(process.env.EVERY || 120)
const KRABS = process.env.KRABS || 'GBLkbudUUwCuWLnaLTRnMca6eyqfqkxGWxYDUcokrabs', BURN_SHARE = 0.6, JUP = 'https://lite-api.jup.ag/swap/v1', SLIP = 300
const STATE = new URL('./state.json', import.meta.url), LOG = new URL('./receipts.jsonl', import.meta.url)
const keeper = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(process.env.KEEPER_KEY || new URL('./keeper-key.json', import.meta.url), 'utf8'))))
const SIM = DRY && process.env.SIM_AS ? new PublicKey(process.env.SIM_AS) : null
const c = new Connection(RPC, 'confirmed'), dbc = new M.DynamicBondingCurveClient(c, 'confirmed'), ME = SIM || keeper.publicKey
const disc = new M.DynamicBondingCurveClient(new Connection(process.env.DISC_RPC || 'https://api.mainnet-beta.solana.com', 'confirmed'), 'confirmed')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), big = (b) => BigInt(b?.toString?.() ?? b ?? 0), now = () => new Date().toISOString().slice(11, 19)
const say = (...a) => console.log(now(), ...a)
const load = () => { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')) } catch { return { pools: {}, rounds: 0 } } }
const keep = (s) => fs.writeFileSync(STATE, JSON.stringify(s, null, 1))
const receipt = (r) => fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), ...r }) + '\n')
const MAX = new BN('18446744073709551615')

const progOf = async (mint) => (await c.getAccountInfo(new PublicKey(mint))).owner
const decOf = async (mint) => (await c.getAccountInfo(new PublicKey(mint))).data[44]
const ata = (mint, prog) => getAssociatedTokenAddressSync(new PublicKey(mint), ME, false, prog)
const balanceOf = async (mint, prog) => { const a = await c.getAccountInfo(ata(mint, prog)); return a ? a.data.readBigUInt64LE(64) : 0n }
async function send(tx, label, extra = []) {
  const { blockhash, lastValidBlockHeight } = await c.getLatestBlockhash()
  if (tx instanceof VersionedTransaction) { if (!SIM) tx.sign([keeper]) } else {
    if (!tx.instructions.some((i) => i.programId.equals(ComputeBudgetProgram.programId))) tx.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 }))
    tx.feePayer = ME; tx.recentBlockhash = blockhash; if (!SIM) tx.sign(keeper, ...extra); else if (extra.length) tx.partialSign(...extra)
  }
  if (DRY) {
    const v = tx instanceof VersionedTransaction ? tx : new VersionedTransaction(tx.compileMessage())
    const sim = await c.simulateTransaction(v, { sigVerify: false, replaceRecentBlockhash: true })
    say('  [dry]', label, sim.value.err ? 'FAIL ' + JSON.stringify(sim.value.err) + ' ' + (sim.value.logs || []).slice(-3).join(' | ') : 'ok'); return null
  }
  const sig = await c.sendRawTransaction(tx.serialize(), { maxRetries: 3 })
  await c.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed'); say('  ', label, sig); return sig
}
async function jupTx(inMint, outMint, amount) {
  const q = await (await fetch(`${JUP}/quote?inputMint=${inMint}&outputMint=${outMint}&amount=${amount}&slippageBps=${SLIP}`)).json(); if (!q.outAmount) throw new Error('no Jupiter route to $KRABS')
  const s = await (await fetch(`${JUP}/swap`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quoteResponse: q, userPublicKey: ME.toBase58(), dynamicComputeUnitLimit: true, prioritizationFeeLamports: 'auto' }) })).json()
  if (!s.swapTransaction) throw new Error('no Jupiter swap'); return VersionedTransaction.deserialize(Buffer.from(s.swapTransaction, 'base64'))
}
async function poolState(pool) {
  const g = await dbc.state.getPool(new PublicKey(pool)), p = g?.poolState || g; if (!p) return null
  const cfg = await dbc.state.getPoolConfig(p.config)
  return { p, cfg, full: big(p.quoteReserve) >= big(cfg.migrationQuoteThreshold), migrated: !!p.isMigrated }
}

// every track: configs whose fee claimer is the keeper, then their pools. No indexer, nothing to trust.
async function discover(S) {
  try {
    for (const cf of await disc.state.getPoolConfigsByOwner(ME)) for (const p of await disc.state.getPoolsByConfig(cf.publicKey)) {
      const pool = p.publicKey.toBase58(); if (S.pools[pool]) continue
      const ps = p.account.poolState || p.account
      S.pools[pool] = { mint: ps.baseMint.toBase58(), artist: cf.account.quoteMint.toBase58(), burned: '0', toKrabs: '0' }; say('found track', ps.baseMint.toBase58(), 'feat.', cf.account.quoteMint.toBase58().slice(0, 6))
    }
  } catch (e) { say('discover failed', e.message) }
}

async function round(S) {
  S.rounds++; await discover(S)
  // claims, summed per artist (several tracks can feature the same coin)
  const got = {}
  for (const [pool, info] of Object.entries(S.pools)) {
    let st; try { st = await poolState(pool) } catch { continue }
    if (!st || st.cfg.feeClaimer.toBase58() !== ME.toBase58()) continue
    const owed = big(st.p.partnerQuoteFee)
    if (owed > 0n) {
      try {
        const prog = await progOf(info.artist), b0 = await balanceOf(info.artist, prog)
        await send(await dbc.partner.claimPartnerTradingFee({ feeClaimer: ME, payer: ME, pool: new PublicKey(pool), maxBaseAmount: MAX, maxQuoteAmount: MAX }), `claim fees of ${info.mint.slice(0, 6)}`)
        const in_ = DRY ? owed : (await balanceOf(info.artist, prog)) - b0; if (in_ > 0n) got[info.artist] = (got[info.artist] || 0n) + in_
      } catch (e) { say('  claim skipped:', e.message) }
    }
    // a full curve graduates; anyone may press it, the liquidity goes where the config says
    if (st.full && !st.migrated) try {
      const r = await dbc.migration.migrateToDammV2({ payer: ME, pool: new PublicKey(pool), dammConfig: M.DAMM_V2_MIGRATION_FEE_ADDRESS[st.cfg.migrationFeeOption] })
      const sig = await send(r.transaction, `graduate ${info.mint.slice(0, 6)}`, [r.firstPositionNftKeypair, r.secondPositionNftKeypair]); if (sig) receipt({ kind: 'graduate', pool, sig })
    } catch (e) { say('  graduate skipped:', e.message) }
  }
  // 60 % of each artist burned, 40 % into $KRABS
  for (const [artist, amount] of Object.entries(got)) {
    try {
      const prog = await progOf(artist), dec = await decOf(artist), burn = amount * BigInt(Math.round(BURN_SHARE * 1000)) / 1000n, rest = amount - burn
      if (burn > 0n) { const sig = await send(new Transaction().add(createBurnCheckedInstruction(ata(artist, prog), new PublicKey(artist), ME, burn, dec, [], prog)), `burn ${(Number(burn) / 10 ** dec).toLocaleString()} of ${artist.slice(0, 6)}`); if (sig) receipt({ kind: 'burn', mint: artist, amount: burn.toString(), sig }) }
      if (rest > 0n && artist !== KRABS) { const sig = await send(await jupTx(artist, KRABS, rest.toString()), `swap ${(Number(rest) / 10 ** dec).toLocaleString()} of ${artist.slice(0, 6)} into $KRABS`); if (sig) receipt({ kind: 'krabs', from: artist, amount: rest.toString(), sig }) }
    } catch (e) { say(`  ${artist.slice(0, 6)} skipped:`, e.message) }
  }
  say(`round ${S.rounds}: ${Object.keys(S.pools).length} tracks, ${Object.keys(got).length} artists paid out`)
}

say(`krabs keeper ${ME.toBase58()} · $KRABS ${KRABS} · ${DRY ? 'dry run' : 'live'} · every ${EVERY}s`)
for (;;) {
  const S = load()
  try { await round(S) } catch (e) { say('round failed:', e.message) }
  if (!DRY) keep(S)
  if (ONCE) break
  await sleep(EVERY * 1000)
}
