// Extrae los contornos de Bowlby One para poder extruir cualquier nombre en 3D. Solo se corre si cambias de fuente.
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
const b = readFileSync('node_modules/@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff'), f = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), out = {}
const q = n => Math.round(n * 1000) / 1000
for (const ch of 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ0123456789&') {
  const g = f.charToGlyph(ch), path = g.getPath(0, 0, 1), cs = []; let c = [], x = 0, y = 0
  const put = (a, b) => { const l = c[c.length - 1]; if (!l || Math.hypot(l[0] - a, l[1] + b) > 0.002) c.push([q(a), q(-b)]) }
  for (const m of path.commands) {
    if (m.type === 'M') { c = []; cs.push(c); put(m.x, m.y) } else if (m.type === 'L') put(m.x, m.y)
    else if (m.type === 'Q') for (let i = 1; i <= 5; i++) { const t = i / 5, k = 1 - t; put(k * k * x + 2 * k * t * m.x1 + t * t * m.x, k * k * y + 2 * k * t * m.y1 + t * t * m.y) }
    else if (m.type === 'C') for (let i = 1; i <= 6; i++) { const t = i / 6, k = 1 - t; put(k ** 3 * x + 3 * k * k * t * m.x1 + 3 * k * t * t * m.x2 + t ** 3 * m.x, k ** 3 * y + 3 * k * k * t * m.y1 + 3 * k * t * t * m.y2 + t ** 3 * m.y) }
    if (m.x !== undefined) { x = m.x; y = m.y }
  }
  out[ch] = cs.filter(k => k.length > 2)
}
writeFileSync('src/three/letras.json', JSON.stringify(out)); console.log(Object.keys(out).length, 'glifos')
