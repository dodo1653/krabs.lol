const fs = require('fs'), f = 'D:/cooks/krabs/film4/film.html'; let h = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!h.includes(a)) throw new Error('miss ' + a.slice(0, 70)); h = h.replace(a, b) }
rep(".huge2{font:600 104px/1 G;letter-spacing:-.03em;", ".huge2{font:600 104px/1 G;letter-spacing:-.03em;font-variant-numeric:tabular-nums;")
rep("[1.7, 195, 166, 1.3, -4, 3]", "[1.7, 40, 166, 1.24, -4, 3]")
rep("mirror.visible = dim.visible = T || M", "mirror.visible = M; dim.visible = T || M; dim.material.opacity = T ? .97 : .86")
fs.writeFileSync(f, h); console.log('ok')
