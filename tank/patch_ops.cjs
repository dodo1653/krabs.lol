const fs = require('fs'), f = 'src/index.js'; let s = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 60)); s = s.replace(a, b) }
rep("return `${c.name} (${c.label}): ${r.error ? 'no answer'", "return `${c.name}: ${r.error ? 'no answer'")
rep("Name the crab and the coin. Use only the numbers you are given.", "Name the crab and the coin. Call the crabs only by their names (Pincer, Hermit, Sidestep, Molt, Shell, Claw), never by a model or company name, and give every action a subject (\"Molt bought...\", never just \"Bought...\"). Use only the numbers you are given.")
fs.writeFileSync(f, s); console.log('ok')
