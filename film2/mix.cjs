// krabs 10 s film audio: sound design only. Hits on every cover cut, typing on the headline and the form, a hit on each section
// change, ticks as the tracker rows land, a low drone under the covers and a slow pulse under the product. -14 LUFS.
const { execSync } = require('child_process')
const DUR = 10, SFX = 'sfx'
const S = []
const hit = (t, v, len) => S.push([`${SFX}/impact.mp3`, t, 0.05, v, len ? 0 : null, len])
for (let i = 0; i < 8; i++) hit(i * 0.235, i === 0 ? 0.6 : 0.22, 0.35)
hit(3.0, 0.8); hit(7.0, 0.6); hit(8.6, 0.75)
S.push([`${SFX}/riser.mp3`, 3.0, 2.9, 0.22, 1.9, 1.05])
for (const [t, v] of [[2.95, 0.26], [6.95, 0.2], [8.55, 0.26]]) S.push([`${SFX}/whoosh.mp3`, t, 0.85, v])
for (const [t, d, v] of [[1.95, 0.75, 0.32], [4.55, 0.5, 0.2], [5.15, 0.3, 0.2]]) S.push([`${SFX}/type.mp3`, t, 0, v, 0.45, d])
for (const t of [3.2, 4.4, 5.7, 7.1, 7.26, 7.42, 7.58]) S.push([`${SFX}/click.mp3`, t, 0.02, 0.35])
let inputs = '-framerate 30 -i frames/f%05d.jpg', f = '', n = 1
const lav = (src) => { inputs += ` -f lavfi -i "${src}"`; return n++ }
const d1 = lav('sine=f=55:r=48000:d=3'), d2 = lav('sine=f=82.4:r=48000:d=3'), rv = lav('anoisesrc=color=brown:amplitude=0.6:r=48000:d=3')
f += `[${d1}:a][${d2}:a][${rv}:a]amix=inputs=3:normalize=0,lowpass=f=420,volume='0.08+0.18*t/3':eval=frame,afade=t=out:st=2.96:d=0.04,aformat=channel_layouts=stereo,apad=whole_dur=${DUR}[b1];`
const kick = lav(`aevalsrc=exprs='sin(2*PI*(44+95*exp(-t*26))*t)*exp(-t*6.5)':s=48000:d=0.5`)
f += `[${kick}:a]aloop=loop=16:size=24000,atrim=duration=7,volume=0.22,afade=t=out:st=6.2:d=0.8,aformat=channel_layouts=stereo,adelay=3000|3000,apad=whole_dur=${DUR}[b2];`
const fx = []
S.forEach(([file, t, pk, vol, ts, tl], i) => {
  inputs += ` -i ${file}`; const start = Math.max(0, t - pk), d = Math.round(start * 1000)
  const trim = ts != null ? `atrim=start=${ts}:duration=${tl},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, tl - 0.06)}:d=0.06,` : ''
  f += `[${n}:a]${trim}aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${d}|${d}[x${i}];`; fx.push(`[x${i}]`); n++
})
f += `${fx.join('')}amix=inputs=${fx.length}:normalize=0[fx];[b1][b2][fx]amix=inputs=3:normalize=0,atrim=duration=${DUR},afade=t=out:st=${DUR - 0.4}:d=0.4,loudnorm=I=-14:TP=-1.5[a]`
execSync(`ffmpeg -loglevel error -y ${inputs} -filter_complex "${f}" -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 17 -preset medium -c:a aac -b:a 192k -t ${DUR} -movflags +faststart ../krabs-launch-v2.mp4`, { stdio: 'inherit', maxBuffer: 1e8 })
console.log('ok')
