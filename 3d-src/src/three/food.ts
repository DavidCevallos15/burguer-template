import * as THREE from 'three'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { BRAND } from '../brand'
import LETRAS from './letras.json'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* ---------- utilidades ---------- */
const N = new ImprovedNoise()
const V3 = THREE.Vector3
type C = THREE.Color
const col = (h: string) => new THREE.Color(h)
const clamp = THREE.MathUtils.clamp
const sm = THREE.MathUtils.smoothstep
export const fbm = (x: number, y: number, z: number, o = 4) => {
  let a = 0.5, s = 0
  for (let i = 0; i < o; i++) { s += a * N.noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5 }
  return s
}
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const cache = new Map<string, unknown>()
const memo = <T,>(k: string, f: () => T): T => {
  if (!cache.has(k)) cache.set(k, f())
  return cache.get(k) as T
}
const mix = (a: C, b: C, t: number) => a.clone().lerp(b, clamp(t, 0, 1))

/** Funde vértices, desplaza por posición y pinta por vértice: base de toda la comida orgánica. */
function organic(geo: THREE.BufferGeometry, move: (p: THREE.Vector3) => void, paint: (p: THREE.Vector3, n: THREE.Vector3) => C) {
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal')
  const g = mergeVertices(geo, 1e-4)
  const pos = g.attributes.position, p = new V3(), n = new V3()
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); move(p); pos.setXYZ(i, p.x, p.y, p.z) }
  g.computeVertexNormals()
  const c = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(g.attributes.normal, i)
    paint(p, n).toArray(c, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return g
}
const lathe = (pts: number[][], seg = 72, smooth = 0) => {
  let v = pts.map(([x, y]) => new THREE.Vector2(x, y))
  if (smooth) v = new THREE.SplineCurve(v).getPoints(smooth).map(q => new THREE.Vector2(Math.max(0, q.x), q.y))
  return new THREE.LatheGeometry(v, seg)
}
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o)
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x }
const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g }
const at = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); return o }

const M = {
  bun: () => memo('m-bun', () => phys({ vertexColors: true, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.4 })),
  matte: () => memo('m-matte', () => std({ vertexColors: true, roughness: 0.72 })),
  meat: () => memo('m-meat', () => phys({ vertexColors: true, roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.45 })),
  wet: () => memo('m-wet', () => phys({ vertexColors: true, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide })),
  leaf: () => memo('m-leaf', () => phys({ vertexColors: true, roughness: 0.5, clearcoat: 0.25, side: THREE.DoubleSide })),
  steel: () => memo('m-steel', () => std({ color: '#d9d9dc', metalness: 1, roughness: 0.24, side: THREE.DoubleSide })),
  flat: (c: string, r = 0.6) => memo('m-' + c + r, () => std({ color: c, roughness: r, side: THREE.DoubleSide })),
  sauce: (c: string) => memo('s-' + c, () => phys({ color: c, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.15 })),
}

export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
const DISPLAY = '"Bowlby One", Impact, sans-serif'
const wordmark = (c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, sub?: string) => {
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'
  // Mismo ancho para cualquier nombre: los largos salen más chicos, nunca cortados
  c.font = `100px ${DISPLAY}`; const fit = Math.min(size * 1.15, (size * 2.35 * 100) / c.measureText(BRAND.name).width)
  c.font = `${fit}px ${DISPLAY}`; c.fillText(BRAND.name, x, y)
  if (sub) { c.font = `${size * 0.36}px ${DISPLAY}`; c.fillText(sub, x, y + size * 0.72) }
}

/* ---------- capas de hamburguesa ---------- */
const bunTop = (seeds = true) => {
  const g = memo('bunTop', () => organic(
    lathe([[0, 0.02], [0.6, 0], [0.95, 0.02], [1.06, 0.14], [1.03, 0.32], [0.86, 0.52], [0.58, 0.66], [0.28, 0.73], [0, 0.745]], 96, 60),
    p => { const k = fbm(p.x * 1.3, p.y * 1.3, p.z * 1.3) * 0.09; p.multiplyScalar(1 + k * sm(p.y, 0.05, 0.3)); p.y += fbm(p.x * 9, 3, p.z * 9, 2) * 0.008 },
    p => {
      const n = fbm(p.x * 3, p.y * 3, p.z * 3) * 0.5 + fbm(p.x * 16, p.y * 16, p.z * 16, 2) * 0.22
      if (p.y < 0.05) return mix(col('#f3cf8e'), col('#c98436'), 0.4 + n)
      return mix(mix(col('#eeb562'), col('#c26a1d'), sm(p.y, 0.05, 0.36) + n), col('#8f430f'), sm(p.y, 0.4, 0.85) * 0.75 + n * 0.5)
    }))
  const out = group(mesh(g, M.bun()))
  if (seeds) {
    const sg = memo('seed', () => { const s = new THREE.SphereGeometry(1, 10, 8); s.scale(0.021, 0.013, 0.037); return s })
    const I = new THREE.InstancedMesh(sg, M.flat('#fff0cd', 0.5), 150), r = rng(7), o = new THREE.Object3D(), ray = new THREE.Raycaster(), m = new THREE.Mesh(g)
    let k = 0
    for (let i = 0; i < 400 && k < 150; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 0.9
      ray.set(new V3(Math.cos(a) * d, 3, Math.sin(a) * d), new V3(0, -1, 0))
      const h = ray.intersectObject(m)[0]; if (!h?.face) continue
      o.position.copy(h.point).addScaledVector(h.face.normal, 0.006)
      o.quaternion.setFromUnitVectors(new V3(0, 1, 0), h.face.normal); o.rotateY(r() * 6.28)
      o.updateMatrix(); I.setMatrixAt(k++, o.matrix)
    }
    I.count = k; I.castShadow = true; out.add(I)
  }
  return out
}
const bunBottom = () => mesh(memo('bunBot', () => organic(
  lathe([[0, 0], [0.8, 0], [0.99, 0.05], [1.05, 0.16], [1.0, 0.27], [0.9, 0.3], [0, 0.3]], 96, 50),
  p => { const k = fbm(p.x * 1.6, p.y, p.z * 1.6) * 0.05; p.x *= 1 + k; p.z *= 1 + k },
  p => { const n = fbm(p.x * 5, p.y * 5, p.z * 5); return p.y > 0.27 ? mix(col('#f5d79b'), col('#b8702a'), 0.35 + n) : mix(col('#b8641f'), col('#efbb6c'), sm(p.y, 0.04, 0.27) + n * 0.5) })), M.bun())

const patty = (seed = 0) => mesh(memo('patty' + seed, () => organic(
  lathe([[0, 0], [0.9, 0], [1.02, 0.05], [1.06, 0.13], [1.0, 0.22], [0.85, 0.25], [0, 0.25]], 170, 44),
  p => {
    const r = Math.hypot(p.x, p.z), e = sm(r, 0.5, 1)
    const k = fbm(p.x * 2.6 + seed * 9, p.y * 4, p.z * 2.6) * 0.13 + Math.abs(fbm(p.x * 8, p.y * 8 + seed, p.z * 8, 3)) * 0.12
    p.x *= 1 + k * e; p.z *= 1 + k * e; p.y += fbm(p.x * 6, seed, p.z * 6) * 0.06
  },
  p => { const n = fbm(p.x * 5, p.y * 7 + seed, p.z * 5) + fbm(p.x * 18, p.y * 18, p.z * 18, 2) * 0.6; return mix(col('#2c1007'), col('#8a4420'), 0.42 + n * 1.2) })), M.meat())

const fillet = () => mesh(memo('fillet', () => organic(
  lathe([[0, 0], [0.9, 0], [1.05, 0.08], [1.08, 0.18], [0.98, 0.3], [0.8, 0.34], [0, 0.34]], 190, 54),
  p => { const k = Math.abs(fbm(p.x * 4.5, p.y * 5, p.z * 4.5, 5)) * 0.34 - 0.03; const r = Math.hypot(p.x, p.z), e = sm(r, 0.3, 1); p.x *= 1 + k * e; p.z *= 1 + k * e; p.y += k * 0.22 * (p.y > 0.15 ? 1 : -0.3) },
  crispPaint)), M.matte())
function crispPaint(p: THREE.Vector3) {
  const n = Math.abs(fbm(p.x * 5, p.y * 5, p.z * 5, 4)) * 2.2 + fbm(p.x * 16, p.y * 16, p.z * 16, 2) * 0.4
  return mix(col('#7a2f06'), col('#ec952a'), 0.12 + n)
}
const cheese = (c1 = '#ffac0a', rot = 0.78) => {
  const g = memo('cheese' + c1, () => organic(new RoundedBoxGeometry(1.86, 0.045, 1.86, 9, 0.02).toNonIndexed() && new THREE.BoxGeometry(1.86, 0.04, 1.86, 44, 1, 44),
    p => {
      const r = Math.hypot(p.x, p.z), o = Math.max(0, r - 0.93)
      if (o > 0) { const k = (r - o * 0.72) / r; p.x *= k; p.z *= k; p.y -= Math.pow(o, 1.05) * 0.95 }
      p.y += fbm(p.x * 2, 1, p.z * 2) * 0.03
    }, p => mix(col(c1), col('#ffd98a'), 0.05 + fbm(p.x * 2, p.y, p.z * 2) * 0.4)))
  return at(mesh(g, memo('m-cheese', () => phys({ vertexColors: true, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.3 }))), 0, 0.03, 0, rot)
}
const ruffle = (key: string, inner: string, outer: string, amp = 1, R = 1.2) => {
  const g = memo('ruf' + key, () => {
    const U = 260, W = 18, pos: number[] = [], c: number[] = [], idx: number[] = []
    for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
      const a = ((i % U) / U) * Math.PI * 2, v = j / W, ca = Math.cos(a), sa = Math.sin(a)
      const r = 0.3 + (R - 0.3) * v + v * fbm(ca * 2.2, sa * 2.2, key.length) * 0.34
      const y = amp * v ** 2.4 * (0.09 * Math.sin(a * 11 + 3 * fbm(ca, sa, 2)) + 0.06 * Math.sin(a * 23 + ca * 4)) + v * fbm(ca * 5, sa * 5, v * 3) * 0.1 - v ** 3 * 0.1
      pos.push(ca * r, y + 0.05, sa * r)
      mix(col(inner), col(outer), v ** 1.6 + fbm(ca * 6, sa * 6, v * 4) * 0.5).toArray(c, c.length)
      if (i < U && j < W) { const q = i * (W + 1) + j; idx.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1) }
    }
    const b = new THREE.BufferGeometry()
    b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setIndex(idx); b.computeVertexNormals()
    return b
  })
  return mesh(g, M.leaf())
}
const lettuce = () => group(ruffle('lech', '#c3df62', '#2f8412'), at(ruffle('lech2', '#a9d24a', '#236f0d', 1.3, 1.13), 0, 0.05, 0, 1))
const slaw = () => group(ruffle('colm', '#c77bc0', '#65115f', 1.5, 1.1), at(ruffle('colmo', '#a04c9c', '#470b4c', 1.8, 1.0), 0, 0.06, 0, 2))
const tomatoG = () => memo('tom', () => organic(
  lathe([[0, 0], [0.52, 0], [0.57, 0.05], [0.52, 0.1], [0.49, 0.1], [0.4, 0.1], [0.3, 0.1], [0.2, 0.1], [0.1, 0.1], [0, 0.1]], 72),
  () => {}, p => { const r = Math.hypot(p.x, p.z), a = Math.atan2(p.z, p.x); if (r > 0.47) return col('#c81e12'); const s = Math.max(0, Math.sin(a * 5)) * sm(r, 0.12, 0.25) * (1 - sm(r, 0.38, 0.46)); return mix(col('#ec5a3c'), col('#b81a10'), s) }))
const tomato = () => group(...[0, 1, 2, 3].map(i => { const a = i * 1.57 + 0.5; const t = at(mesh(tomatoG(), M.wet()), Math.cos(a) * 0.52, 0.01 * (i % 2) + i * 0.012, Math.sin(a) * 0.52, i); t.rotation.z = 0.05; return t }))
const onion = (c = '#fbf7ee') => group(...[0, 1, 2, 3, 4].map(i => { const a = i * 1.256 + 0.2, t = mesh(memo('oni', () => { const g = new THREE.TorusGeometry(0.4, 0.052, 12, 48); g.rotateX(Math.PI / 2); g.scale(1, 1.1, 1); return g }), memo('m-on' + c, () => phys({ color: c, roughness: 0.25, clearcoat: 0.5 }))); return at(t, Math.cos(a) * 0.58, 0.05 + (i % 3) * 0.02, Math.sin(a) * 0.58) }))
const pickles = () => {
  const g = memo('pick', () => organic(lathe([[0, 0], [0.2, 0], [0.235, 0.04], [0.2, 0.08], [0.15, 0.08], [0.08, 0.08], [0, 0.08]], 40), p => { const r = Math.hypot(p.x, p.z), a = Math.atan2(p.z, p.x); if (r > 0.18) { const k = 1 + 0.05 * Math.sin(a * 14); p.x *= k; p.z *= k } }, p => Math.hypot(p.x, p.z) > 0.19 ? col('#4f6f17') : mix(col('#b9c65a'), col('#7f9a2a'), 0.4 + fbm(p.x * 12, 0, p.z * 12))))
  return group(...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.897 + 0.3; const m = at(mesh(g, M.wet()), Math.cos(a) * 0.72, 0.01 * (i % 3), Math.sin(a) * 0.72, i); m.rotation.x = 0.08; return m }))
}
const sauce = (c: string) => {
  const g = memo('sau' + c, () => organic(lathe([[0, 0], [0.8, 0], [1.0, 0.03], [0.8, 0.07], [0, 0.07]], 120, 24),
    p => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z), k = 0.9 + 0.16 * Math.sin(a * 7 + c.length) * Math.sin(a * 3 + 1); p.x *= k; p.z *= k; if (r > 0.86) p.y -= Math.max(0, Math.sin(a * 7 + c.length)) * 0.14 }, () => col('#ffffff')))
  return mesh(g, M.sauce(c))
}
const bacon = () => group(...[0, 1, 2].map(i => {
  const g = memo('bac', () => organic(new THREE.BoxGeometry(2.36, 0.035, 0.34, 80, 1, 12), p => { p.y += Math.sin(p.x * 9) * 0.045 - Math.max(0, Math.abs(p.x) - 0.95) * 0.5; p.z += Math.sin(p.x * 5) * 0.04 }, p => mix(col('#7a1d10'), col('#e58f6b'), sm(Math.sin(p.z * 26 + fbm(p.x * 3, 0, p.z * 3) * 6), 0.1, 0.9))))
  return at(mesh(g, M.meat()), 0, 0.06 + i * 0.01, (i - 1) * 0.5, i * 0.35 - 0.3)
}))

type Layer = 'corona' | 'brioche' | 'lechuga' | 'col' | 'mayo' | 'ketchup' | 'tomate' | 'cebolla' | 'morada' | 'pepinillos' | 'cheddar' | 'cheddar2' | 'blanco' | 'carne' | 'carne2' | 'pollo' | 'tocino' | 'base' | 'veg'
const LAYER: Record<Layer, [() => THREE.Object3D, number]> = {
  corona: [() => bunTop(), 0.7], brioche: [() => { const b = bunTop(false); (b.children[0] as THREE.Mesh).material = memo('m-bri', () => phys({ vertexColors: true, color: '#e39a5c', roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.15 })); return b }, 0.7], base: [bunBottom, 0.3], lechuga: [lettuce, 0.13], col: [slaw, 0.15],
  mayo: [() => sauce('#fff3d6'), 0.045], ketchup: [() => sauce('#c3170d'), 0.045], tomate: [tomato, 0.13], cebolla: [() => onion(), 0.1], morada: [() => onion('#c0438f'), 0.1],
  pepinillos: [pickles, 0.09], cheddar: [() => cheese(), 0.05], cheddar2: [() => cheese('#ffac0a', 0.1), 0.05], blanco: [() => cheese('#ffe08f', 0.4), 0.05],
  carne: [() => patty(0), 0.25], carne2: [() => patty(1), 0.25], pollo: [fillet, 0.34], tocino: [bacon, 0.1], veg: [() => { const m = patty(0).clone(); m.material = memo('m-veg', () => std({ color: '#9a7a35', roughness: 0.8 })); return m }, 0.25],
}
/** De arriba hacia abajo. Devuelve el grupo con cada capa como hijo (userData.y = altura de reposo). */
export function burger(layers: Layer[]) {
  const g = group(); let y = 0
  const objs = [...layers].reverse().map(l => { const [mk, h] = LAYER[l]; const w = group(mk()); w.position.y = y; w.userData.y = y; y += h; return w })
  objs.reverse().forEach(o => g.add(o))
  return g
}
export const DOBLE: Layer[] = ['corona', 'lechuga', 'ketchup', 'tomate', 'cebolla', 'pepinillos', 'cheddar2', 'carne2', 'cheddar', 'carne', 'base']

/* ---------- papas ---------- */
const fryG = () => memo('fry', () => { const g = new RoundedBoxGeometry(1, 0.1, 0.1, 2, 0.02); const p = g.attributes.position, c: number[] = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + x * x * 0.1); mix(col('#ffffff'), col('#d58b3a'), sm(Math.abs(x), 0.36, 0.52) * 0.8).toArray(c, c.length) } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g })
const wedgeG = () => memo('wedge', () => organic(new THREE.SphereGeometry(0.5, 48, 30), p => { for (const q of [1, -1]) { const nx = -0.58, nz = 0.81 * q, d = p.x * nx + p.z * nz; if (d > 0) { p.x -= d * nx; p.z -= d * nz } } p.x *= 0.7; p.z *= 0.7; p.y *= 1.15; const k = 1 + fbm(p.x * 6, p.y * 6, p.z * 6) * 0.12; p.multiplyScalar(k) }, p => { const r = Math.hypot(p.x, p.z); return mix(col('#ffd77c'), col('#a85d16'), sm(r, 0.2, 0.33) + fbm(p.x * 9, p.y * 9, p.z * 9)) }))
function pile(n: number, c1: string, c2: string, seed: number, w: number, d: number, y0: number, heap: number, len = [0.8, 1.3], upright = 0) {
  const I = new THREE.InstancedMesh(fryG(), memo('m-fry', () => std({ vertexColors: true, roughness: 0.55 })), n), r = rng(seed), o = new THREE.Object3D()
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()), k = i / n
    o.position.set(Math.cos(a) * q * w * (1 - k * 0.45), y0 + heap * k * (1 - q * 0.6), Math.sin(a) * q * d * (1 - k * 0.45))
    o.rotation.set((r() - 0.5) * 0.7, k < 0.45 ? (r() - 0.5) * 0.5 : (r() - 0.5) * 2.6, (r() - 0.5) * (0.35 + k * 0.7))
    if (k < 0.45) o.position.x *= 0.45
    if (upright) { o.rotation.set((r() - 0.5) * 0.7 * upright, r() * 6.28, 1.57 + (r() - 0.5) * 0.85) }
    const s = len[0] + r() * (len[1] - len[0]); o.scale.set(s, 1 + r() * 0.25, 1 + r() * 0.25)
    o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, mix(col(c1), col(c2), r()))
  }
  I.castShadow = I.receiveShadow = true
  return I
}
const trayTex = (bg: string, fg: string) => memo('tt' + bg + fg, () => canvasTex(512, 256, c => { c.fillStyle = bg; c.fillRect(0, 0, 512, 256); c.fillStyle = fg; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 32, 256); c.lineTo(i * 32 + 16, 214); c.lineTo(i * 32 + 32, 256); c.fill() } wordmark(c, 256, 122, 92, fg) }))
function tray(bg = '#fff3dc', fg = '#d52a1a') {
  const g = memo('tray', () => {
    const B = [[-0.62, -0.32], [0.62, -0.32], [0.62, 0.32], [-0.62, 0.32]], T = [[-0.98, -0.6], [0.98, -0.6], [0.98, 0.6], [-0.98, 0.6]], h = 0.5
    const pos: number[] = [], uv: number[] = []
    const quad = (a: number[], b: number[], c: number[], d: number[]) => { [a, b, c, a, c, d].forEach(v => pos.push(...v)); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1) }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([B[j][0], 0, B[j][1]], [B[i][0], 0, B[i][1]], [T[i][0], h, T[i][1]], [T[j][0], h, T[j][1]]) }
    quad([B[0][0], 0.01, B[0][1]], [B[1][0], 0.01, B[1][1]], [B[2][0], 0.01, B[2][1]], [B[3][0], 0.01, B[3][1]])
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.computeVertexNormals(); return b
  })
  return mesh(g, memo('m-tray' + bg + fg, () => std({ map: trayTex(bg, fg), roughness: 0.7, side: THREE.DoubleSide })))
}
const drizzle = (c: string, seed: number, y: number, w = 0.62, d = 0.36) => {
  const r = rng(seed), g = group()
  for (let k = 0; k < 3; k++) {
    const pts = Array.from({ length: 12 }, (_, i) => { const x = (i / 11 - 0.5) * 2 * w; return new V3(x, y + 0.1 - x * x * 0.55 + r() * 0.03 - (d * (0.4 + k * 0.25)) ** 2 * 1.2, (i % 2 ? 1 : -1) * d * (0.4 + k * 0.25) + r() * 0.1) })
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.036, 10), M.sauce(c)))
  }
  return g
}
const bits = (c: string, n: number, seed: number, w: number, d: number, y: number, s = 0.05) => {
  const I = new THREE.InstancedMesh(memo('bit', () => new THREE.IcosahedronGeometry(1, 1)), M.flat(c, 0.7), n), r = rng(seed), o = new THREE.Object3D()
  for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()); o.position.set(Math.cos(a) * q * w, y - q * q * 0.32 + r() * 0.05, Math.sin(a) * q * d); o.rotation.set(r() * 6, r() * 6, 0); o.scale.set(s * (0.6 + r()), s * 0.5, s * (0.5 + r())); o.updateMatrix(); I.setMatrixAt(i, o.matrix) }
  I.castShadow = true; return I
}
const fries = (c1 = '#ffdc62', c2 = '#ffb62c', seed = 3) => group(tray(), pile(120, c1, c2, seed, 0.7, 0.42, 0.38, 0.62))
const wedges = () => { const g = group(tray('#d52a1a', '#fff3dc')), r = rng(12); for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()), k = i / 26; const m = mesh(wedgeG(), M.matte()); m.position.set(Math.cos(a) * q * 0.62, 0.36 + k * 0.5 * (1 - q * 0.5), Math.sin(a) * q * 0.34); m.rotation.set(r() * 6, r() * 6, r() * 6); m.scale.setScalar(0.78); g.add(m) } return g }
const cone = () => {
  const t = memo('chk', () => { const x = canvasTex(256, 128, c => { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#231014' : '#fff3dc'; c.fillRect(i * 16, j * 16, 16, 16) } }); x.wrapS = THREE.RepeatWrapping; return x })
  const g = group(mesh(memo('coneg', () => { const c = new THREE.CylinderGeometry(0.68, 0.06, 1.7, 60, 1, true); c.translate(0, 0.85, 0); return c }), memo('m-chk', () => std({ map: t, roughness: 0.7, side: THREE.DoubleSide }))))
  const f = pile(60, '#ffdc62', '#ffb62c', 9, 0.36, 0.36, 1.62, 0.36, [0.5, 0.72], 0.6); g.add(f, at(drizzle('#ffae1a', 4, 1.92, 0.42, 0.34)), bits('#8c2a16', 26, 5, 0.4, 0.4, 2.02))
  g.rotation.z = -0.1; return group(g)
}

/* ---------- lata, salsas, bebidas ---------- */
const can = (bg: string, fg: string, sub: string) => {
  const tex = memo('can' + sub, () => canvasTex(1024, 512, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 512)
    c.fillStyle = fg; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, 402 + Math.sin((x / 1024) * Math.PI * 12) * 20); c.lineTo(1024, 512); c.lineTo(0, 512); c.fill()
    for (const x of [256, 768]) { wordmark(c, x, 190, 132, fg); c.font = `62px ${DISPLAY}`; c.fillText(sub, x, 318) }
    c.fillStyle = bg; c.font = `28px ${DISPLAY}`; for (const x of [256, 768]) c.fillText('355 ML', x, 468)
  }))
  const body = mesh(memo('canb', () => { const g = new THREE.CylinderGeometry(0.36, 0.36, 1.14, 64, 1, true); g.translate(0, 0.68, 0); return g }), memo('m-can' + sub, () => phys({ map: tex, metalness: 0.35, roughness: 0.3, clearcoat: 0.6 })))
  const cap = mesh(memo('canc', () => lathe([[0, 0.05], [0.25, 0.04], [0.28, 0], [0.31, 0.02], [0.36, 0.11]], 64)), M.steel())
  const top = mesh(memo('cant', () => lathe([[0.36, 1.25], [0.31, 1.35], [0.31, 1.385], [0.29, 1.385], [0.275, 1.34], [0, 1.34]], 64)), M.steel())
  const tab = mesh(memo('cantab', () => { const g = new THREE.TorusGeometry(0.07, 0.018, 8, 24); g.rotateX(1.57); g.scale(1.5, 1, 1); g.translate(0.03, 1.36, 0); return g }), M.steel())
  return group(at(group(body, cap, top, tab), 0, 0, 0, -Math.PI / 2))
}
const cup = (c: string) => group(
  mesh(memo('cup', () => lathe([[0, 0], [0.24, 0], [0.27, 0.02], [0.36, 0.33], [0.385, 0.34], [0.385, 0.355], [0.345, 0.35], [0.25, 0.04], [0, 0.03]], 56)), M.steel()),
  mesh(memo('cupS' + c, () => organic(lathe([[0.342, 0.285], [0.24, 0.3], [0.12, 0.315], [0, 0.31]], 56, 18), p => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z); p.y += Math.sin(a * 2 + r * 26) * 0.012 * (1 - r / 0.35) }, () => col('#ffffff'))), M.sauce(c)))
const shake = () => {
  const t = memo('shk', () => canvasTex(512, 512, c => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#f07f8c'; for (let i = 0; i < 8; i++) c.fillRect(i * 64, 0, 32, 512); c.fillStyle = '#fff3dc'; c.beginPath(); c.ellipse(256, 270, 108, 76, 0, 0, 7); c.fill(); wordmark(c, 256, 276, 76, '#d52a1a') }))
  const cream = mesh(memo('cream', () => organic(new THREE.TorusKnotGeometry(0.001, 0.001, 3, 3) && lathe([[0, 0], [0.46, 0], [0.5, 0.1], [0.4, 0.2], [0.42, 0.28], [0.28, 0.4], [0.28, 0.47], [0.13, 0.58], [0.05, 0.74], [0, 0.78]], 80, 60), p => { const a = Math.atan2(p.z, p.x), k = 1 + 0.09 * Math.sin(a * 7 + p.y * 9); p.x *= k; p.z *= k }, () => col('#fff8ea'))), M.bun())
  const straw = mesh(memo('straw', () => new THREE.CylinderGeometry(0.045, 0.045, 1.2, 16)), M.flat('#d52a1a', 0.4)); straw.position.set(0.18, 1.85, 0); straw.rotation.z = -0.18
  const cherry = at(mesh(memo('cher', () => new THREE.SphereGeometry(0.1, 24, 18)), M.sauce('#b50d16')), -0.02, 2.02, 0.03)
  return group(at(mesh(memo('shkc', () => { const g = new THREE.CylinderGeometry(0.5, 0.35, 1.3, 60, 1, true); g.translate(0, 0.65, 0); return g }), memo('m-shk', () => std({ map: t, roughness: 0.6, side: THREE.DoubleSide }))), 0, 0, 0, Math.PI), at(cream, 0, 1.28), straw, cherry)
}

/* ---------- pollo ---------- */
const crisp = (seed: number, sx = 1, sy = 0.8, sz = 0.85, rough = 1) => mesh(memo(`cr${seed}${sx}${rough}`, () => organic(new THREE.IcosahedronGeometry(0.5, 26),
  p => { const q = p.clone().multiplyScalar(3.4).addScalar(seed * 5.1); const k = fbm(q.x * 0.5, q.y * 0.5, q.z * 0.5) * 0.45 + Math.abs(fbm(q.x, q.y, q.z, 5)) * 0.62 * rough; p.multiplyScalar(0.86 + k); p.set(p.x * sx, p.y * sy, p.z * sz) }, crispPaint)), M.matte())
const nuggets = (n = 9) => { const g = group(), P = [[-0.5, 0, 0.1], [0, 0, 0.3], [0.5, 0, 0.05], [-0.25, 0, -0.35], [0.28, 0, -0.38], [-0.24, 0.42, 0.02], [0.25, 0.42, 0.04], [0.02, 0.4, -0.3], [0.02, 0.8, -0.05]]; for (let i = 0; i < n; i++) { const m = crisp(i % 4, 0.92, 0.8, 0.88, 0.6); m.position.set(P[i][0], P[i][1] + 0.24, P[i][2]); m.rotation.set(i, i * 2, i * 0.5); m.scale.setScalar(0.62); g.add(m) } return g }
const wing = (s: number) => { const g = group(crisp(s + 10, 1.35, 0.7, 0.8), at(crisp(s + 11, 0.8, 0.7, 0.75), 0.52, 0.02, 0.12)); return g }
const wings = () => { const g = group(); [[-0.55, 0.26, 0.2, 0.3], [0.45, 0.26, 0.28, -0.4], [0, 0.26, -0.35, 1.2], [-0.05, 0.66, 0.02, 2.4]].forEach(([x, y, z, r], i) => g.add(at(wing(i % 2), x, y, z, r, 0.82))); return g }
const bucket = () => {
  const t = memo('bkt', () => canvasTex(1024, 512, c => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#d52a1a' : '#fff3dc'; c.fillRect(i * 32, 0, 32, 512) } for (const x of [256, 768]) { c.fillStyle = '#fff3dc'; c.beginPath(); c.ellipse(x, 256, 150, 126, 0, 0, 7); c.fill(); c.lineWidth = 9; c.strokeStyle = '#d52a1a'; c.stroke(); wordmark(c, x, 238, 112, '#d52a1a', 'BALDE') } }))
  const g = group(at(mesh(memo('bktg', () => { const c = new THREE.CylinderGeometry(0.86, 0.64, 1.3, 72, 1, true); c.translate(0, 0.65, 0); return c }), memo('m-bkt', () => std({ map: t, roughness: 0.55, side: THREE.DoubleSide }))), 0, 0, 0, -Math.PI / 2), at(mesh(memo('bktr', () => { const r = new THREE.TorusGeometry(0.87, 0.035, 12, 72); r.rotateX(1.57); return r }), M.flat('#fff3dc')), 0, 1.3))
  ;[[-0.4, 1.32, 0.3], [0.38, 1.34, 0.32], [0, 1.3, -0.4], [-0.45, 1.36, -0.2], [0.45, 1.36, -0.18], [0, 1.4, 0.36], [-0.18, 1.68, 0], [0.24, 1.7, 0.06]].forEach(([x, y, z], i) => { const m = crisp(20 + (i % 3), 1.15, 0.9, 0.9); m.position.set(x, y, z); m.rotation.set(i * 1.3, i * 2.1, i); m.scale.setScalar(0.84); g.add(m) })
  return g
}

/* ---------- pizza ---------- */
export type PizzaKind = 'rueda' | 'blanca' | 'filo'
const PZ = { rueda: { a: '#ffc850', b: '#e07a16', s: '#c02c08', th: 0.02, char: 0.25 }, blanca: { a: '#fff0c4', b: '#eebb60', s: '#dda54c', th: -0.1, char: 0.35 }, filo: { a: '#ffe7ae', b: '#efa63c', s: '#a81a06', th: 0.12, char: 0.9 } }
const pizzaTex = (k: PizzaKind) => memo('pz' + k, () => {
  const S = 640, q = PZ[k], A = col(q.a), B = col(q.b), SA = col(q.s), c1 = col('#e2a456'), c2 = col('#a85a1c'), ch = col('#2a130a'), br = col('#b56a25')
  return canvasTex(S, S, c => {
    const im = c.createImageData(S, S), t = new THREE.Color(), seed = k.length * 3
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i / S) * 2 - 1, y = (j / S) * 2 - 1, r = Math.hypot(x, y); if (r > 1.02) continue
      const n1 = fbm(x * 3 + seed, y * 3, 1, 4), n2 = fbm(x * 9, y * 9 + seed, 2, 3)
      if (r + n2 * 0.05 > 0.855) { t.copy(c1).lerp(c2, clamp(0.45 + n1 * 1.4 + n2, 0, 1)); const b = sm(fbm(x * 6 + 4, y * 6, seed, 3), 0.32 - q.char * 0.3, 0.5 - q.char * 0.22); t.lerp(ch, b * (0.35 + q.char * 0.5)) }
      else { t.copy(A).lerp(B, clamp(0.35 + n2 * 1.5, 0, 1)); const s = Math.max(sm(n1 + n2 * 0.4, 0.13 - q.th, 0.24 - q.th), sm(r, 0.78, 0.86) * 0.85); t.lerp(SA, s); t.lerp(br, sm(fbm(x * 7 + 9, y * 7, 5, 3), 0.18, 0.34) * 0.6) }
      t.convertLinearToSRGB(); const o = (j * S + i) * 4; im.data[o] = t.r * 255; im.data[o + 1] = t.g * 255; im.data[o + 2] = t.b * 255; im.data[o + 3] = 255
    }
    c.putImageData(im, 0, 0)
  })
})
const pizzaH = (r: number, x: number, z: number) => r > 0.84 ? 0.05 + 0.11 * Math.pow(Math.sin(clamp((r - 0.84) / 0.17, 0, 1) * Math.PI), 0.6) * (1 + fbm(x * 6, 0, z * 6) * 0.9) : 0.055 + fbm(x * 8, 1, z * 8, 3) * 0.035
/** Un octavo de pizza centrado en +Z, con la punta en el origen (radio 1). */
export function sector(kind: PizzaKind, idx: number) {
  const A0 = idx * (Math.PI / 4), g = group()
  const geo = memo(`sec${idx}`, () => {
    const U = 22, W = 40, pos: number[] = [], uv: number[] = [], ix: number[] = []
    const P = (a: number, r: number) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, pizzaH(r, x, z), z] }
    for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const a = A0 + (i / U - 0.5) * (Math.PI / 4), r = (j / W) * 1.005, p = P(a, r); pos.push(...p); uv.push(p[0] / 2 + 0.5, p[2] / 2 + 0.5); if (i < U && j < W) { const q = i * (W + 1) + j; ix.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1) } }
    for (const e of [-0.5, 0.5]) { const a = A0 + e * (Math.PI / 4), b = pos.length / 3; for (let j = 0; j <= W; j++) { const p = P(a, (j / W) * 1.005); pos.push(...p, p[0], 0, p[2]); const u = Math.sin(a) * 0.9, v = Math.cos(a) * 0.9; uv.push(u / 2 + 0.5, v / 2 + 0.5, u / 2 + 0.5, v / 2 + 0.5); if (j < W) { const q = b + j * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(ix); b.computeVertexNormals(); return b
  })
  g.add(mesh(geo, memo('m-pz' + kind, () => { const t = pizzaTex(kind); t.flipY = false; t.needsUpdate = true; return phys({ map: t, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35, side: THREE.DoubleSide }) })))
  const r = rng(idx * 17 + kind.length), put = (o: THREE.Object3D, rr: number, da: number, y = 0.075) => { const a = A0 + da; o.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); o.rotation.y = r() * 6; g.add(o) }
  if (kind !== 'blanca') {
    const pep = memo('pep' + kind, () => organic(lathe([[0, 0.012], [0.07, 0.012], [0.105, 0.03], [0.118, 0.038], [0.12, 0.02], [0.1, 0]], 40, 24), () => {}, p => mix(col(kind === 'filo' ? '#7d1409' : '#b8301a'), col('#e2603a'), 0.3 + fbm(p.x * 22, p.y * 9, p.z * 22) * 1.3 - sm(Math.hypot(p.x, p.z), 0.095, 0.12) * 0.5)))
    put(mesh(pep, M.wet()), 0.66, 0.16 + r() * 0.05); put(mesh(pep, M.wet()), idx % 2 ? 0.44 : 0.7, idx % 2 ? -0.05 : -0.2)
    if (idx % 2) put(mesh(pep, M.wet()), 0.73, -0.21)
  } else for (let i = 0; i < 3; i++) { const m = mesh(memo('mush', () => organic(new THREE.SphereGeometry(0.1, 20, 14), p => { p.y *= 0.35 }, p => mix(col('#f6dfb8'), col('#8a5a30'), sm(Math.hypot(p.x, p.z), 0.05, 0.1)))), M.matte()); put(m, 0.35 + i * 0.17, (r() - 0.5) * 0.4) }
  const leaf = memo('basil', () => organic(new THREE.PlaneGeometry(0.2, 0.11, 14, 8), p => { p.y *= Math.sqrt(Math.max(0, 1 - (p.x / 0.1) ** 2)); const y = p.y; p.y = Math.abs(y) * 0.5 + p.x * p.x * 2; p.z = y }, p => mix(col('#1d6b1c'), col('#4ea32c'), Math.abs(p.z) * 14)))
  if (kind !== 'filo' || idx % 3 === 0) for (let i = 0; i < 2; i++) put(mesh(leaf, M.leaf()), 0.3 + r() * 0.45, (r() - 0.5) * 0.45, 0.09)
  return g
}
export const pizza = (k: PizzaKind) => { const g = group(); for (let i = 0; i < 8; i++) g.add(sector(k, i)); return g }
export const pan = () => mesh(memo('pan', () => lathe([[0, 0], [1.08, 0], [1.13, 0.03], [1.15, 0.09], [1.12, 0.09], [1.09, 0.03], [0, 0.015]], 110)), M.steel())

/* ---------- dulces ---------- */
const donut = (glaze: string, spr: string[]) => {
  const dough = mesh(memo('dough', () => organic(new THREE.TorusGeometry(0.5, 0.25, 36, 90), p => { const [x, y, z] = [p.x, p.y, p.z]; p.set(x, z, -y); p.multiplyScalar(1 + fbm(x * 3, y * 3, z * 3) * 0.06) }, p => mix(col('#b8651d'), col('#f4c987'), Math.exp(-((p.y / 0.07) ** 2)) + fbm(p.x * 6, p.y * 6, p.z * 6) * 0.4))), M.bun())
  const gl = mesh(memo('gl' + glaze, () => organic(new THREE.TorusGeometry(0.5, 0.268, 44, 140), p => { const [x, y, z] = [p.x, p.y, p.z]; p.set(x, z, -y); const a = Math.atan2(p.z, p.x), out = Math.hypot(p.x, p.z) > 0.5, lim = -0.01 + 0.055 * Math.sin(a * 6) + 0.035 * Math.sin(a * 11 + 1) + (out ? 0 : 0.05); if (p.y < lim) { const cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5; p.x = cx + (p.x - cx) * 0.8; p.z = cz + (p.z - cz) * 0.8; p.y *= 0.8 } }, () => col('#ffffff'))), M.sauce(glaze))
  const I = new THREE.InstancedMesh(memo('sprk', () => new THREE.CapsuleGeometry(0.014, 0.05, 4, 8)), memo('m-sprk', () => std({ roughness: 0.4 })), 90), r = rng(5), o = new THREE.Object3D()
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, b = 0.35 + r() * 2.4, n = new V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); o.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5).addScaledVector(n, 0.272); o.quaternion.setFromUnitVectors(new V3(0, 0, 1), n); o.rotateZ(r() * 6); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, col(spr[i % spr.length])) }
  I.castShadow = true
  return group(at(group(dough, gl, I), 0, 0.25))
}

/* ---------- empaque, balanza, letras ---------- */
export const bag = () => {
  const tex = memo('bagt', () => canvasTex(512, 640, c => { c.fillStyle = '#d2a268'; c.fillRect(0, 0, 512, 640); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${i % 2 ? '255,230,190' : '110,70,30'},.10)`; c.fillRect(Math.random() * 512, Math.random() * 640, 1 + Math.random() * 14, 1) } wordmark(c, 256, 350, 176, '#d52a1a'); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 16, 20); c.lineTo(i * 32 + 32, 0); c.fill() } }))
  const side = memo('bags', () => canvasTex(256, 640, c => { c.fillStyle = '#c4935a'; c.fillRect(0, 0, 256, 640); c.fillStyle = 'rgba(90,50,20,.16)'; c.fillRect(126, 0, 4, 640); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 16, 20); c.lineTo(i * 32 + 32, 0); c.fill() } }))
  const mk = (w: number, t: THREE.Texture, s: number) => { const g = new THREE.PlaneGeometry(w, 2, 20, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, fbm(p.getX(i) * 1.6 + s, p.getY(i) * 1.6, s, 3) * 0.09 * (1 - Math.abs(p.getX(i)) / (w / 2))); g.translate(0, 1, 0); g.computeVertexNormals(); return mesh(g, std({ map: t, alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide })) }
  const f = mk(1.6, tex, 1), b = mk(1.6, tex, 2), l = mk(0.95, side, 3), r = mk(0.95, side, 4)
  f.position.z = 0.475; b.position.z = -0.475; b.rotation.y = Math.PI; l.position.x = -0.8; l.rotation.y = -Math.PI / 2; r.position.x = 0.8; r.rotation.y = Math.PI / 2
  return group(f, b, l, r)
}
export const dialTex = () => canvasTex(512, 512, c => {
  c.fillStyle = '#fff7e6'; c.fillRect(0, 0, 512, 512); c.translate(256, 256)
  for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, big = i % 10 === 0; c.strokeStyle = '#3a0c1c'; c.lineWidth = big ? 9 : 3; c.beginPath(); c.moveTo(Math.sin(a) * 232, -Math.cos(a) * 232); c.lineTo(Math.sin(a) * (big ? 198 : 212), -Math.cos(a) * (big ? 198 : 212)); c.stroke() }
  c.fillStyle = '#3a0c1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `34px ${DISPLAY}`
  ;['0', '500', '1 kg', '1.5', '2 kg', '2.5'].forEach((s, i) => { const a = (i / 6) * 6.283; c.fillText(s, Math.sin(a) * 156, -Math.cos(a) * 156) })
  c.fillStyle = '#d52a1a'; c.font = `100px ${DISPLAY}`; c.font = `${Math.min(44, 12000 / c.measureText(BRAND.name).width)}px ${DISPLAY}`; c.fillText(BRAND.name, 0, 78)
})
export function scale() {
  const red = memo('m-scale', () => phys({ color: '#cf2316', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12 }))
  const s = new THREE.Shape(); s.moveTo(-1.02, 0); s.lineTo(1.02, 0); s.quadraticCurveTo(1.02, 0.5, 0.82, 1.5); s.quadraticCurveTo(0.78, 1.68, 0.6, 1.68); s.lineTo(-0.6, 1.68); s.quadraticCurveTo(-0.78, 1.68, -0.82, 1.5); s.quadraticCurveTo(-1.02, 0.5, -1.02, 0)
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 8, curveSegments: 24 }); bg.translate(0, 0.12, -0.45)
  const dial = mesh(new THREE.CircleGeometry(0.62, 64), std({ map: dialTex(), roughness: 0.5 })); dial.position.set(0, 0.9, 0.552); dial.castShadow = false
  const ring = mesh(new THREE.TorusGeometry(0.64, 0.045, 16, 80), M.steel()); ring.position.set(0, 0.9, 0.55)
  const needle = new THREE.Group(); const nb = mesh(new THREE.BoxGeometry(0.03, 0.56, 0.012), M.flat('#3a0c1c')); nb.position.y = 0.2; needle.add(nb, mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24).rotateX(1.57), M.flat('#d52a1a'))); needle.position.set(0, 0.9, 0.58)
  const stem = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 32), M.steel()); stem.position.y = 1.98
  const plate = mesh(lathe([[0, 0], [1.3, 0.01], [1.62, 0.1], [1.78, 0.2], [1.8, 0.22], [1.76, 0.22], [1.58, 0.13], [1.28, 0.05], [0, 0.04]], 100), M.steel()); const top = group(plate); top.position.y = 2.1
  const g = group(mesh(bg, red), dial, ring, needle, stem, top)
  ;[-0.75, 0.75].forEach(x => g.add(at(mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 24), M.flat('#231014')), x, 0.02, 0)))
  return { group: g, needle, top }
}
/** Letra extruida desde el contorno de la fuente, con el origen en su centro y el alto pedido. */
export function letter(ch: string, wScale: number, h: number) {
  const cs = (LETRAS as unknown as Record<string, number[][][]>)[ch] ?? LETRAS.O as unknown as number[][][], sp = new THREE.ShapePath()
  sp.subPaths = cs.map(c => new THREE.Path(c.map(p => new THREE.Vector2(p[0], p[1]))))
  const g = new THREE.ExtrudeGeometry(sp.toShapes(), { depth: 0.55, bevelSize: 0.012, bevelThickness: 0.06, bevelSegments: 5 })
  g.computeBoundingBox(); const b = g.boundingBox!, d = b.getSize(new V3()); g.scale(wScale, h / d.y, 1); g.center(); g.computeVertexNormals()
  return { obj: group(mesh(g, memo('m-letter', () => phys({ color: '#d52a1a', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 })))), w: d.x * wScale }
}

/* ---------- registro ---------- */
const SPR = ['#fff3dc', '#f5a81c', '#e2453a', '#3aa0c9']
export const MODELS: Record<string, () => THREE.Object3D> = {
  doble: () => burger(DOBLE),
  simple: () => burger(['corona', 'mayo', 'lechuga', 'tomate', 'cheddar', 'carne', 'pepinillos', 'base']),
  crocante: () => burger(['corona', 'col', 'mayo', 'pollo', 'pepinillos', 'base']),
  huerta: () => burger(['corona', 'lechuga', 'tomate', 'morada', 'blanco', 'veg', 'lechuga', 'base']),
  torre: () => burger(['brioche', 'mayo', 'lechuga', 'tomate', 'morada', 'tocino', 'blanco', 'carne', 'cheddar2', 'carne2', 'base']),
  bbq: () => burger(['brioche', 'cebolla', 'tocino', 'cheddar', 'carne2', 'ketchup', 'pepinillos', 'base']),
  papas: () => fries(),
  cono: cone,
  queso: () => group(fries('#ffdc62', '#ffb62c', 8), at(drizzle('#ffa91a', 2, 0.94)), at(drizzle('#ffbf3c', 6, 0.98, 0.5, 0.3)), bits('#7c2412', 34, 4, 0.55, 0.32, 1.12)),
  ajo: () => group(tray('#3a0c1c', '#fff3dc'), pile(120, '#ffe58a', '#ffc85a', 21, 0.7, 0.42, 0.38, 0.62), bits('#3f8f1f', 90, 7, 0.66, 0.36, 1.1, 0.035), bits('#fff6df', 50, 8, 0.62, 0.34, 1.1, 0.035)),
  gajos: wedges,
  camote: () => group(tray('#f5a81c', '#3a0c1c'), pile(120, '#ff8f2e', '#e2620f', 31, 0.7, 0.42, 0.38, 0.62)),
  cola: () => can('#d52a1a', '#fff3dc', 'COLA'),
  limon: () => can('#0f7a4a', '#ffd23f', 'LIMÓN'),
  dips: () => group(at(cup('#c3170d'), -0.42, 0, 0.12), at(cup('#ffae1a'), 0.42, 0, 0.12), at(cup('#fff3d6'), 0, 0, -0.42)),
  ketchup: () => cup('#c3170d'),
  balde: bucket, alitas: wings, nuggets: () => nuggets(),
  nugget1: () => { const m = crisp(1, 0.92, 0.8, 0.88, 0.6); m.position.y = 0.3; m.scale.setScalar(0.7); return group(m) },
  porcion: () => { const s = sector('rueda', 0); s.position.set(0, 0, -0.62); return group(s) },
  donaChoco: () => donut('#3b160b', SPR), donaFresa: () => donut('#f2849a', ['#fff3dc', '#d52a1a', '#fff', '#f5a81c']),
  batido: shake,
  pzRueda: () => pizza('rueda'), pzBlanca: () => pizza('blanca'), pzFilo: () => pizza('filo'),
}
/** Tamaño relativo de cada modelo en una escena compartida. */
export const SIZE: Record<string, number> = { pzRueda: 1.7, pzBlanca: 1.7, pzFilo: 1.7, papas: 0.95, cola: 1.02, limon: 1.02, ketchup: 1.05, donaChoco: 0.85, donaFresa: 0.85, porcion: 1.6, balde: 1.1 }
export const model = (id: string) => { const g = group(memo('tpl-' + id, () => MODELS[id]()).clone()); g.scale.setScalar(SIZE[id] ?? 1); return g }
export { group, at, mesh, M }
