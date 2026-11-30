// krabs image posts: one idea per post, a one-line headline, 1 to 3 short lines of mechanics. node captions.cjs
const U = 'krabs.lol'
const P = [
  ['01-every-coin-can-be-featured.png', `Every coin can be featured.\n\nLaunch a coin on Meteora featuring any coin you pick. Every buy of yours buys it first.\n\n${U}`],
  ['02-every-buy-buys-the-artist-first.png', `Every buy buys the artist first.\n\nYour coin trades against the coin it features, so every play of your track is a buy of the artist.`],
  ['03-pick-any-coin.png', `Pick any coin. Launch yours featuring it.\n\nOn Meteora, a new coin can pair with any token. Not just SOL.`],
  ['04-any-coin-can-be-the-artist.png', `Any coin can be the artist.\n\n$WIF, $BONK, $POPCAT, $GOAT, $PNUT, or anything with a CA.`],
  ['05-one-buy-two-coins.png', `One buy. Two coins.\n\nSOL into the artist, the artist into your coin. Every time.`],
  ['06-fees-split-at-launch.png', `Fees split at launch.\n\n50% to you. 30% buys the artist and burns it. 20% buys $KRABS. The release fee buys $KRABS too.`],
  ['07-what-a-tracker-sees.png', `What a tracker sees when you release on krabs:\n\na wallet with no past, funded through Privacy Rings, holding nothing.\n\nWhat it doesn't see: you.`],
  ['08-a-new-shell-for-every-release.png', `A new shell for every release.\n\nLike a hermit crab: a fresh wallet, used once, left empty.`],
  ['09-no-trail-back-to-you.png', `No trail back to you.\n\nEvery coin can be featured. Nobody can see who featured it.\n\n${U}`],
]
const n = (s) => [...s.replace(/\bkrabs\.lol\S*/g, 'x'.repeat(23))].length
let out = ''
for (const [img, t] of P) { const c = n(t); console.log(String(c).padStart(3), c > 280 ? 'TOO LONG' : 'ok', img); out += `--- ${img} (${c}/280)\n${t}\n\n` }
require('fs').writeFileSync('FINAL - post these/captions.txt', out)
