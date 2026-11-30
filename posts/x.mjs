// krabs X posts (no blue check: 280 max, bio 160, links count 23). node x.mjs
const P = {
list: `THE KRABS LIST IS OPEN.

pump.fun now pairs new coins with any token. krabs is where you launch them.

Pick any coin, release yours featuring it, and every buy of yours buys it first.

Get on the list before releases open:
krabs.lol`,
bio: `pump.fun now pairs new coins with any token. krabs lets you launch a coin featuring any coin. Every buy of yours buys it first.`,
p1: `pump.fun now lets a new coin trade against any token. Not just SOL.

So we built krabs.

Launch a coin featuring any coin you pick. Every buy of yours buys it first.

Every coin can be featured.

krabs.lol`,
p2: `How krabs works:

1. Pick an artist. Any pump.fun coin, or paste a CA.
2. Release your track. It launches paired with that coin.
3. Every play is a buy. SOL → the artist → your coin, in one transaction.

Your launch pumps the coin it features.`,
p3: `Royalties on every krabs track are written into the coin at launch:

• 50% to you
• 30% buys the featured coin and burns it
• 20% buys $KRABS

Communities get paid when you feature them. So they want you to.`,
p4: `GM (feat. WIF)
Late Night Bids (feat. BONK)
Diamond Hands (feat. PUMP)

Every coin on pump.fun is an artist now.

Get notified when releases open:
krabs.lol`,
ca: `$KRABS

<CA>

Every coin can be featured.

krabs.lol`,
}
for (const [k, v] of Object.entries(P)) {
  const n = [...v.replace('<CA>', 'x'.repeat(44)).replace(/krabs.lolS*/g, 'x'.repeat(23))].length
  console.log(`== ${k} (${n}/${k === 'bio' ? 160 : 280})${n > (k === 'bio' ? 160 : 280) ? ' TOO LONG' : ''}\n${v}\n`)
}
