# krabs

**Every coin can be featured.**

On Meteora a new coin can pair with any token, not just SOL. krabs launches your coin on Meteora, paired with any coin you pick, so every buy of yours buys it first. A new coin is a track, the coin it pairs with is the artist it features, and a buy is a play.

Live: **https://krabs.lol** · Docs: https://krabs.lol/docs

$KRABS: `GBLkbudUUwCuWLnaLTRnMca6eyqfqkxGWxYDUcokrabs`

Keeper (fee wallet of every release): `CLt3K36FUfGtifE3ibPdgs9B4iyFuywV72rUkxCUo6X2`, source in `keeper/`

![krabs banner](brand/krabs-banner-v4.png)

## The mark

The current mark mixes the two looks krabs has had: the feat mascot (a round head with headphones) built the way the dark krabs claw was built, cut into thin glass plates lit ember from behind. Its eyes are two crisp white bars, the one white thing on black, so it reads from a thumbnail in a trading feed.

<p><img src="brand/krabs-mark-v4.png" width="420" alt="krabs mark v4"></p>

Rendered in three.js: `brand/mascot_rib.html` (one page, every setting in the URL), banner composed by `brand/compose_v4.html`.

```
brand/mascot_rib.html?sc=1.75&ay=-20&ey=0.5&ew=.1&eh=.27&eyeb=1.1&ed=.22&bloom=.25&ex=.27
```

### Earlier marks

| Ember claw (sliced) | Ember claw, v2 | Glass claw | feat mascot |
|---|---|---|---|
| <img src="brand/krabs-ticker-ember.png" width="200"> | <img src="brand/krabs-ticker-v2.png" width="200"> | <img src="brand/krabs-mark.png" width="200"> | <img src="site/img/mascot3d.svg" width="200"> |

The claws come from `brand/claw_rib.html` and `brand/claw.html`; `tools/` holds the work renders and previews made along the way.

## The site

| Home | App |
|---|---|
| <img src="docs/site-home.jpg" width="440"> | <img src="docs/site-app.jpg" width="440"> |

- `site/index.html`: the landing (coin covers drifting as record sleeves, the mascot in the headline, the waitlist).
- `site/app.html`: the app (charts by plays, live plays tape, a now-playing bar, release a track). It currently shows sample tracks until real releases start; the artists and their market caps are real Solana coins.
- `site/api/notify.js`: the waitlist (needs `LIST_TOKEN` on the server).

## Launch film

`film/krabs-launch.mp4`, made with `film/render.mjs` + `film/director.js` (frame-exact renders in headless Edge), music `film/m2.mp3`.

## Posts

`posts/x-posts.txt` and `posts/x.mjs` (the posts, counted for X's limits).

## Layout

```
site/    the website (static + one serverless function), deployed to krabs.lol
brand/   marks, banners and their three.js renderers (brand/lib = three.js)
film/    the launch film and its renderer
posts/   X posts
tools/   work renders, previews and checks
docs/    screenshots for this page
```

Independent. Not affiliated with Meteora.
