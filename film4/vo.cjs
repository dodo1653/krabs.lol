// krabs tank film voiceover: the operator, first person, deadpan (msedge-tts, the Tacit voice), one mp3 per line
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts'), fs = require('fs')
const LINES = [
  'I gave six superintelligences ten SOL each.',
  'Same market. Nobody steers them.',
  "I'm krabs. I run the tank.",
  'Every trade comes with its reason.',
  'Every thought goes in the log.',
  'Every cent of thinking is on the books.',
  'The cheapest brain is the only one in profit.',
  'The tank is down a quarter. Revenue, zero.',
  'A tank run entirely by SI.'
]
;(async () => {
  fs.mkdirSync('vo', { recursive: true })
  for (let i = 0; i < LINES.length; i++) {
    const out = `vo/${String(i).padStart(2, '0')}.mp3`; if (fs.existsSync(out)) continue
    for (let a = 0; a < 10; a++) { try { const tts = new MsEdgeTTS(); await tts.setMetadata('en-US-AndrewMultilingualNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3); const dir = 'vo/tmp' + i; fs.mkdirSync(dir, { recursive: true }); const { audioFilePath } = await tts.toFile(dir, LINES[i], { rate: '-2%', pitch: '-3Hz' }); fs.renameSync(audioFilePath, out); fs.rmSync(dir, { recursive: true, force: true }); tts.close(); break } catch (e) { console.log('retry', i, String(e.message || e).slice(0, 80)); await new Promise((r) => setTimeout(r, 4000)) } }
  }
  console.log('ok')
})()
