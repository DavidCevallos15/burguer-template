// Renderiza los sprites (src/sprites/*.webp) con Chromium headless. Uso: npm run bake [ids…]
import { createServer } from 'vite'
import { writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const only = process.argv.slice(2)
const s = await createServer({ server: { port: 5199 }, logLevel: 'error' }); await s.listen()
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
p.setDefaultTimeout(550000)
await p.goto('http://localhost:5199/bake.html'); await p.waitForFunction(() => window.run)
const out = await p.evaluate(o => window.run(o), only.length ? only : undefined)
mkdirSync('src/sprites', { recursive: true })
for (const [k, v] of Object.entries(out)) writeFileSync(`src/sprites/${k}.webp`, Buffer.from(v.split(',')[1], 'base64'))
console.log(Object.keys(out).length, 'sprites'); await b.close(); await s.close(); process.exit(0)
