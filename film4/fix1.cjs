const fs = require('fs'), f = 'D:/cooks/krabs/film4/film.html'; let h = fs.readFileSync(f, 'utf8')
const rep = (a, b) => { if (!h.includes(a)) throw new Error('miss ' + a.slice(0, 70)); h = h.replace(a, b) }
rep("new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .32, toneMapped: false })); m.position.set(0, .9, -7.5)", "new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .13, toneMapped: false })); m.position.set(0, 1.6, -11)")
rep("new THREE.PlaneGeometry(24, 7)", "new THREE.PlaneGeometry(34, 10)")
rep("new THREE.MeshBasicMaterial({ color: 0x070505, transparent: true, opacity: .72 })", "new THREE.MeshBasicMaterial({ color: 0x070505, transparent: true, opacity: .86 })")
rep("new THREE.MeshPhysicalMaterial({ color: 0x1a110e, roughness: .9 })", "new THREE.MeshPhysicalMaterial({ color: 0x0c0807, roughness: .95, envMapIntensity: .2 })")
rep("tankLight.intensity = 14 * kl", "tankLight.intensity = 7 * kl")
rep("p = [lerp(-1.2, -.6, k), lerp(4.6, 1.15, k), lerp(16, 9.4, k)]; look = [0, lerp(-.2, -.75, k), 0]", "p = [lerp(-1.0, -.3, k), lerp(3.4, 1.0, k), lerp(16, 10.6, k)]; look = [0, lerp(-.5, -.6, k), 0]")
// labels: alternate heights so neighbours never overlap
rep("el.style.left = x + 'px'; el.style.top = (y - 8 + (1 - k) * 18) + 'px'", "el.style.left = x + 'px'; el.style.top = (y - 8 - (i % 2) * 58 + (1 - k) * 18) + 'px'")
rep("const orbit = end ? -.32 + tm * .045 : -.75 + ex(tm / 2) * .5 + tm * .04", "const orbit = end ? -.32 + tm * .045 : -.42 + ex(tm / 2) * .22 + tm * .04")
// console framing: v1/v2 = point of interest (console px from centre) x scale
rep(`trades: [[0, 0, 40, .9, -14, 10], [.7, -40, -20, 1.0, -7, 5], [1.6, -330, -60, 1.3, -4, 3]],`, `trades: [[0, 0, 40, .9, -14, 10], [.7, -40, -20, 1.0, -7, 5], [1.7, 390, 52, 1.3, -4, 3]],`)
rep(`thinking: [[0, -40, 0, 1.06, 6, 4], [1.2, 140, 120, 1.34, 4, 3]],`, `thinking: [[0, -40, 0, 1.04, 6, 4], [1.0, -73, -183, 1.22, 4, 3]],`)
rep(`treasury: [[0, 0, -10, 1.02, -6, 4], [1.6, 80, -210, 1.3, -4, 3]],`, `treasury: [[0, 0, -10, 1.02, -6, 4], [1.7, 195, 166, 1.3, -4, 3]],`)
rep(`board: [[0, 0, 0, 1.02, 6, 4], [1.2, 130, 160, 1.34, 4, 2]],`, `board: [[0, 0, 0, 1.02, 6, 4], [1.2, 78, -169, 1.3, 4, 2]],`)
rep(`over: [[0, 0, 0, 1.0, -5, 5], [.5, 330, 140, 1.55, -3, 3], [2.6, 280, 120, 1.6, -2, 2]]`, `over: [[0, 0, 0, 1.0, -5, 5], [.6, -720, -165, 1.5, -3, 3], [2.0, -700, -160, 1.52, -2, 2], [2.55, 840, -165, 1.5, 2, 2]]`)
fs.writeFileSync(f, h); console.log('ok')
