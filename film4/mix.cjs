// krabs tank film: the operator's voice at its cues, the dark trap bed (its drop at 57.5 s lands on the crab build at 6.6 s),
// ducked under the voice, SFX on the cuts, clicks on the tab presses, typing under the operator line, -14 LUFS.
// Music: "Dark Trap Beat Atmosphere" by echoes_of_lumen (Pixabay). SFX: Pixabay.
const { execSync } = require('child_process')
const DUR = 27.6, OFFSET = 57.5 - 6.6
const VO = [0.2, 4.05, 6.75, 9.65, 12.15, 14.45, 17.25, 20.55, 24.55]
const S = []   // [file, film time of its peak, peak offset in file, volume, trim length]
for (const t of [6.6, 9.5, 24.0]) S.push(['sfx/whoosh.mp3', t, 0.85, 0.32])
S.push(['sfx/riser.mp3', 6.6, 2.9, 0.26], ['sfx/impact.mp3', 6.6, 0.05, 0.55], ['sfx/impact.mp3', 7.78, 0.05, 0.3], ['sfx/impact.mp3', 24.52, 0.05, 0.42])
for (const t of [11.94, 14.24, 17.04, 20.34]) S.push(['sfx/click.mp3', t, 0.02, 0.5])
for (let i = 0; i < 6; i++) S.push(['sfx/click.mp3', 4.25 + i * 0.3, 0.02, 0.16])
S.push(['sfx/type.mp3', 12.58, 0, 0.2, 1.7])
let inputs = '-framerate 60 -i frames/f%05d.jpg -i music/cand1.mp3', f = '', n = 2
f += `[1:a]atrim=start=${OFFSET}:duration=${DUR},asetpts=PTS-STARTPTS,aresample=48000,highshelf=f=1600:g=-5,afade=t=in:d=0.4,afade=t=out:st=${DUR - 1.2}:d=1.2,volume=0.42[mu];`
const vo = []; VO.forEach((t, i) => { inputs += ` -i vo/0${i}.mp3`; const d = Math.round(t * 1000); f += `[${n}:a]aresample=48000,adelay=${d}|${d},volume=1.6[v${i}];`; vo.push(`[v${i}]`); n++ })
f += `${vo.join('')}amix=inputs=${vo.length}:normalize=0,apad=whole_dur=${DUR},asplit=2[vo][sc];`
const fx = []; S.forEach(([file, t, pk, vol, tl], i) => { inputs += ` -i ${file}`; const d = Math.round(Math.max(0, t - pk) * 1000); f += `[${n}:a]${tl ? `atrim=duration=${tl},afade=t=out:st=${tl - 0.25}:d=0.25,` : ''}aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${d}|${d}[x${i}];`; fx.push(`[x${i}]`); n++ })
f += `${fx.join('')}amix=inputs=${fx.length}:normalize=0[fx];[mu][sc]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=400[duck];[duck][fx][vo]amix=inputs=3:normalize=0,atrim=duration=${DUR},loudnorm=I=-14:TP=-1.5[a]`
execSync(`ffmpeg -loglevel error -y ${inputs} -filter_complex "${f}" -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 17 -preset medium -c:a aac -b:a 192k -t ${DUR} -movflags +faststart ../krabs-tank-launch.mp4`, { stdio: 'inherit', maxBuffer: 1e8 })
console.log('ok')
