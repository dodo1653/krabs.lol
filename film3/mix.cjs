// krabs film: voice at its cues, the dark trap bed (its drop at 57.5 s lands on the mark at 2.5 s), ducked under the voice, SFX on the
// cuts, -14 LUFS. Music: "Dark Trap Beat Atmosphere" by echoes_of_lumen (Pixabay). SFX: Pixabay.
const { execSync } = require('child_process')
const DUR = 12.4, VO = [0.25, 2.75, 4.45, 7.85], OFFSET = 57.5 - 2.5
const S = []   // [file, film time of its peak, peak offset in file, volume, trim start, trim length]
for (const t of [2.45, 4.35, 9.25, 10.55]) S.push(['sfx/whoosh.mp3', t, 0.85, 0.3])
S.push(['sfx/riser.mp3', 2.5, 2.9, 0.28], ['sfx/impact.mp3', 2.5, 0.05, 0.55], ['sfx/impact.mp3', 3.55, 0.05, 0.32], ['sfx/impact.mp3', 10.6, 0.05, 0.4])
for (const t of [5.4, 5.95, 6.55, 9.42, 9.62, 9.82]) S.push(['sfx/click.mp3', t, 0.02, 0.4])
let inputs = '-framerate 60 -i frames/f%05d.jpg -i music/cand1.mp3', f = '', n = 2
f += `[1:a]atrim=start=${OFFSET}:duration=${DUR},asetpts=PTS-STARTPTS,aresample=48000,highshelf=f=1600:g=-5,afade=t=in:d=0.3,afade=t=out:st=${DUR - 0.9}:d=0.9,volume=0.42[mu];`
const vo = []; VO.forEach((t, i) => { inputs += ` -i vo/0${i}.mp3`; const d = Math.round(t * 1000); f += `[${n}:a]aresample=48000,adelay=${d}|${d},volume=1.6[v${i}];`; vo.push(`[v${i}]`); n++ })
f += `${vo.join('')}amix=inputs=${vo.length}:normalize=0,apad=whole_dur=${DUR},asplit=2[vo][sc];`
const fx = []; S.forEach(([file, t, pk, vol, ts, tl], i) => { inputs += ` -i ${file}`; const d = Math.round(Math.max(0, t - pk) * 1000); f += `[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${d}|${d}[x${i}];`; fx.push(`[x${i}]`); n++ })
f += `${fx.join('')}amix=inputs=${fx.length}:normalize=0[fx];[mu][sc]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=400[duck];[duck][fx][vo]amix=inputs=3:normalize=0,atrim=duration=${DUR},loudnorm=I=-14:TP=-1.5[a]`
execSync(`ffmpeg -loglevel error -y ${inputs} -filter_complex "${f}" -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 17 -preset medium -c:a aac -b:a 192k -t ${DUR} -movflags +faststart ../krabs-launch-v3.mp4`, { stdio: 'inherit', maxBuffer: 1e8 })
console.log('ok')
