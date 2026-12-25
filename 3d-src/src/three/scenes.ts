import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { BRAND } from '../brand'
import { bag, burger, DOBLE, letter, model, pan, scale, sector, M, mesh, type PizzaKind } from './food'
import { frame, makeScene, type View } from './stage'

export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const damp = THREE.MathUtils.damp

/* ---------- 1. Hero: un combo que cae sobre la mesa ---------- */
type Put = [id: string, x: number, z: number, s?: number, ry?: number]
const TABLE: Record<string, Put[]> = {
  doble: [['doble', -0.95, 0, 1.18, -0.1], ['papas', 1.05, -0.25, 1.05, 0.3], ['cola', 2.3, -0.45, 1.1, 0.25], ['ketchup', 0.62, 0.95, 0.95]],
  rueda: [['pzRueda', -0.75, 0, 0.86], ['cola', 1.7, -0.1, 1.05, 0.2], ['limon', 2.55, -0.35, 1.05, -0.25], ['dips', 1.65, 1.05, 0.9]],
  crocante: [['balde', -1.5, -0.1, 1.02, 0.1], ['nuggets', 1.02, 0.45, 0.92, 0.4], ['papas', 0.35, -0.85, 1.05, 0.25], ['cola', 2.35, -0.4, 1.1, 0.2], ['ketchup', -0.18, 1.0, 0.9]],
  todo: [['pzRueda', -1.7, -0.75, 0.86], ['doble', -0.35, 0.3, 0.98, 0.1], ['papas', 1.25, -0.1, 0.9, 0.25], ['nuggets', 1.55, 0.95, 0.55], ['cola', 2.45, -0.4, 1, 0.2], ['donaChoco', -1.85, 0.95, 0.72]],
}
export function heroScene(id: string): View {
  const s = makeScene(24, 0.4, 4.2), root = new THREE.Group(); s.scene.add(root)
  const items = TABLE[id].map(([m, x, z, k = 1, ry = 0], i) => {
    const o = model(m), w = new THREE.Group(); w.add(o); w.scale.setScalar(k)
    // La pizza va parada, como un letrero
    if (m.startsWith('pz')) { o.rotation.x = 1.12; o.position.y = 1.55 ; o.position.z = -0.3 }
    w.position.set(x, 0, z); w.rotation.y = ry; root.add(w)
    return { w, o, ry, y: calm ? 0 : 5 + i * 1.3, v: 0, spin: m.startsWith('pz') }
  })
  let px = 0, py = 0, a = 1
  return {
    ...s,
    resize(aspect) {
      a = aspect; const tall = aspect < 1.35
      // En vertical el plato fuerte va al centro y lo demás forma una fila adelante
      items.forEach((i, k) => {
        const [, x, z, q = 1] = TABLE[id][k], n = items.length - 1
        if (tall) { i.w.position.x = k ? (n > 1 ? -1.3 + (2.6 * (k - 1)) / (n - 1) : 0) : 0; i.w.position.z = k ? 1.75 : -0.35; i.w.scale.setScalar(q * (k ? (n > 3 ? 0.62 : 0.78) : 1)) }
        else { i.w.position.x = x; i.w.position.z = z; i.w.scale.setScalar(q) }
      })
      if (tall) frame(s.camera, aspect, 4.1, 4.3, V(0, 1.22, 0.4), 0.34); else frame(s.camera, aspect, 8.2, 4.75, V(0.3, 1.42, 0), 0.17)
    },
    update(dt, t, p) {
      px = damp(px, p.over ? p.x : 0, 4, dt); py = damp(py, p.over ? p.y : 0, 4, dt)
      root.rotation.y = px * (a < 1.35 ? 0.1 : 0.2); root.rotation.x = py * 0.04
      for (const i of items) {
        i.v -= 26 * dt; i.y += i.v * dt
        if (i.y < 0) { i.y = 0; i.v = i.v < -2 ? -i.v * 0.28 : 0 }
        i.w.position.y = i.y
        const sq = i.y === 0 ? 1 : 1 + Math.min(0.05, Math.abs(i.v) * 0.004); i.w.children[0].scale.y = i.o.scale.x * sq
        if (i.spin) i.o.children[0].rotation.y = (calm ? 0 : t * 0.12) + px * 0.6
        else i.w.rotation.y = i.ry + px * 0.25
      }
    },
  }
}

/* ---------- 2. Capas: la hamburguesa se desarma con el scroll ---------- */
export interface LayersView extends View { progress(p: number): void }
export function layersScene(): LayersView {
  const s = makeScene(24, 0.36, 4), b = burger(DOBLE); s.scene.add(b)
  let goal = 0, cur = 0, tall = false
  return {
    ...s, progress(p) { goal = p },
    resize(a) { tall = a < 1.35; frame(s.camera, a, tall ? 3.0 : 5.6, tall ? 2.95 : 3.5, V(tall ? 0 : 0.05, tall ? 1.05 : 1.12, 0), 0.13) },
    update(dt, t, p) {
      cur = calm ? goal : damp(cur, goal, 9, dt)
      b.rotation.y = cur * 0.16 + (p.over ? p.x * 0.3 : 0)
      b.children.forEach((l, i) => {
        const k = THREE.MathUtils.clamp(cur - i, 0, 1), near = THREE.MathUtils.clamp(1 - Math.abs(cur - i), 0, 1)
        l.position.y = l.userData.y + k * k * (tall ? 1.5 : 4.6) + near * (1 - k) * 0.05
        l.position.x = k * k * (tall ? 2.6 : 0.9) * (i % 2 ? 1 : -1); l.scale.setScalar(tall ? Math.max(0.01, 1 - k * k) : 1); l.rotation.z = k * (i % 2 ? -0.5 : 0.5)
        l.visible = k < 0.98
      })
    },
  }
}

/* ---------- física compartida ---------- */
function bodyFor(obj: THREE.Object3D, mass: number, round = false) {
  obj.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(obj, true), sz = box.getSize(V(0, 0, 0)), c = box.getCenter(V(0, 0, 0))
  const w = new THREE.Group(); obj.position.sub(c); w.add(obj)
  const body = new CANNON.Body({ mass, linearDamping: 0.12, angularDamping: 0.3 })
  body.addShape(round ? new CANNON.Sphere(Math.max(sz.x, sz.y, sz.z) * 0.46) : new CANNON.Box(new CANNON.Vec3(sz.x * 0.45, sz.y * 0.5, sz.z * 0.45)))
  return { w, body, sz }
}
const sync = (w: THREE.Object3D, b: CANNON.Body) => { w.position.set(b.position.x, b.position.y, b.position.z); w.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w) }

/* ---------- 3. Balanza ---------- */
export interface ScaleView extends View { drop(id: string): void; clear(): void; weight(g: number): void }
export function scaleScene(onHit: () => void): ScaleView {
  const s = makeScene(24, 0.36, 5), sc = scale(); s.scene.add(sc.group)
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) }); world.defaultContactMaterial.friction = 0.55; world.defaultContactMaterial.restitution = 0.12
  const plate = new CANNON.Body({ mass: 0 }); plate.addShape(new CANNON.Box(new CANNON.Vec3(1.5, 0.1, 1.5)), new CANNON.Vec3(0, 2.04, 0))
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, q = new CANNON.Quaternion(); q.setFromEuler(0, -a, 0); plate.addShape(new CANNON.Box(new CANNON.Vec3(0.08, 4, 0.34)), new CANNON.Vec3(Math.cos(a) * 1.62, 5.8, Math.sin(a) * 1.62), q) }
  world.addBody(plate)
  let items: { w: THREE.Object3D; body: CANNON.Body; out: number; hit: boolean }[] = [], g = 0, ang = 0, va = 0, dip = 0
  return {
    ...s,
    drop(id) {
      const o = new THREE.Group(); o.add(model(id)); o.scale.setScalar(0.52)
      const { w, body } = bodyFor(o, 1, id.startsWith('nugget1'))
      const n = items.length, a = n * 2.4; body.position.set(Math.cos(a) * (n ? 0.72 : 0), 5.4, Math.sin(a) * (n ? 0.5 : 0)); body.quaternion.setFromEuler(0, (n % 3) * 0.4 - 0.4, 0)
      const it = { w, body, out: 0, hit: false }; body.addEventListener('collide', () => { if (!it.hit) { it.hit = true; dip = 0.14; onHit() } })
      world.addBody(body); s.scene.add(w); items.push(it); sync(w, body)
      if (calm) for (let i = 0; i < 90; i++) world.step(1 / 60)
    },
    clear() { items.forEach(i => { i.out = 0.001; world.removeBody(i.body) }) },
    weight(x) { g = x },
    resize(a) { const tall = a < 1; frame(s.camera, a, tall ? 4.1 : 5.4, tall ? 4.5 : 4.9, V(0, tall ? 1.95 : 2.0, 0), 0.17) },
    update(dt) {
      world.step(1 / 60, dt, 3)
      const goal = Math.min(g / 3000, 1.02) * Math.PI * 2
      va += (goal - ang) * 70 * dt; va *= Math.exp(-6 * dt); ang += va * dt; if (calm) ang = goal
      sc.needle.rotation.z = -ang; dip = damp(dip, 0, 9, dt); sc.top.position.y = 2.1 - dip * 0.5
      items = items.filter(i => {
        if (!i.out) { sync(i.w, i.body); return true }
        i.out += dt; i.w.position.x += dt * 9 * i.out * 4; i.w.position.y += dt * 3; i.w.rotation.z -= dt * 6
        if (i.out > 0.7 || calm) { s.scene.remove(i.w); return false } return true
      })
    },
  }
}

/* ---------- 4. Pizza: girar y estirar ---------- */
export interface PizzaView extends View { pull(): void; down(x: number, y: number): 'pull' | 'spin' | null; move(x: number, y: number): void; up(): void }
const strandG = new THREE.LatheGeometry([[0.034, 0], [0.016, 0.12], [0.008, 0.4], [0.007, 0.6], [0.014, 0.88], [0.03, 1]].map(p => new THREE.Vector2(p[0], p[1])), 10)
export function pizzaScene(kind: PizzaKind, onCm: (cm: number) => void): PizzaView {
  const s = makeScene(24, 0.4, 2.6), tilt = new THREE.Group(), spin = new THREE.Group(), slices = Array.from({ length: 8 }, (_, i) => sector(kind, i))
  spin.add(...slices); spin.position.y = 0.04; tilt.add(pan(), spin); s.scene.add(tilt)
  const cheeseM = M.sauce(kind === 'rueda' ? '#ffc64a' : '#ffe3a0')
  const strands = Array.from({ length: 26 }, (_, i) => { const m = mesh(strandG, cheeseM); m.visible = false; spin.add(m); return { m, side: i % 2 ? 1 : -1, r: 0.12 + (i / 26) * 0.7 + ((i * 7) % 5) * 0.008, y: 0.05 + ((i * 3) % 4) * 0.008, len: 0.8 + ((i * 11) % 9) * 0.1 } })
  let ang = 0.3, vel = calm ? 0 : 0.5, mode: 'pull' | 'spin' | null = null, idx = 0, d = 0, want = 0, auto = 0, last = V(0, 0, 0), start = 0, snap: number | null = null, cm = -1
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -0.1), hit = V(0, 0, 0), up = V(0, 1, 0), a = V(0, 0, 0), b = V(0, 0, 0)
  const pick = (x: number, y: number) => { ray.setFromCamera(new THREE.Vector2(x, -y), s.camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null }
  const aim = () => { idx = ((Math.round(-ang / (Math.PI / 4)) % 8) + 8) % 8; const k = Math.round((ang + idx * (Math.PI / 4)) / (Math.PI * 2)); snap = -idx * (Math.PI / 4) + k * Math.PI * 2; vel = 0 }
  return {
    ...s,
    pull() { if (!mode && !auto) { aim(); auto = 0.001 } },
    down(x, y) {
      const h = pick(x, y); if (!h || auto) return null; const r = Math.hypot(h.x, h.z); if (r > 1.25) return null
      last = h; mode = h.z > 0.3 && Math.abs(h.x) < h.z * 0.5 ? 'pull' : 'spin'
      if (mode === 'pull') { aim(); start = h.z } else vel = 0
      return mode
    },
    move(x, y) {
      const h = pick(x, y); if (!h) return
      if (mode === 'pull') want = THREE.MathUtils.clamp((h.z - start) * 1.25, 0, 1.45)
      if (mode === 'spin') { let k = Math.atan2(h.x, h.z) - Math.atan2(last.x, last.z); if (k > Math.PI) k -= 6.283; if (k < -Math.PI) k += 6.283; ang += k; vel = vel * 0.6 + k * 60 * 0.4; last = h }
    },
    up() { mode = null; want = 0 },
    resize(asp) { const tall = asp < 1; frame(s.camera, asp, tall ? 2.65 : 3.3, tall ? 3.1 : 2.75, V(0, 0.05, tall ? 0.25 : 0.22), 1.02) },
    update(dt, t) {
      if (auto) { auto += dt; want = auto < 1.3 ? 1.3 * Math.sin(Math.min(1, auto / 1.1) * Math.PI / 2) : 0; if (auto > 1.9) auto = 0 }
      if (snap !== null) { ang = damp(ang, snap, 16, dt); if (d < 0.01 && !mode && !auto) snap = null }
      else if (mode !== 'spin') { vel *= Math.exp(-0.9 * dt); if (!calm && Math.abs(vel) < 0.12) vel = 0.12; ang += vel * dt }
      d = damp(d, want, mode === 'pull' || auto ? 14 : 9, dt); spin.rotation.y = ang
      const A = idx * (Math.PI / 4), dir = a.set(Math.sin(A), 0, Math.cos(A)).clone()
      slices.forEach((q, i) => i === idx ? q.position.copy(dir).multiplyScalar(d).setY(Math.min(d, 0.5) * 0.35) : q.position.set(0, 0, 0))
      for (const k of strands) {
        const on = d > 0.015 && d < k.len * 1.25; k.m.visible = on; if (!on) continue
        const e = A + k.side * (Math.PI / 8); a.set(Math.sin(e) * k.r, k.y, Math.cos(e) * k.r); b.copy(a).addScaledVector(dir, d); b.y += Math.min(d, 0.5) * 0.35
        const e2 = V(Math.cos(A), 0, -Math.sin(A)).multiplyScalar(-k.side * 0.03); b.add(e2)
        const L = a.distanceTo(b), th = 1.25 / (0.6 + L * 1.6); k.m.position.copy(a); k.m.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); k.m.scale.set(th, L, th)
      }
      const c = Math.round(d * 28); if (c !== cm) { cm = c; onCm(c) }
      tilt.position.y = calm ? 0 : Math.sin(t * 0.9) * 0.01
    },
  }
}

/* ---------- 5. Funda del pedido ---------- */
export interface BagView extends View { drop(id: string): void }
export function bagScene(): BagView {
  const s = makeScene(24, 0.42, 4), b = bag(), can = model('cola'); b.scale.setScalar(1.12); b.rotation.y = 0.22
  can.position.set(1.42, 0, 0.75); can.rotation.y = 0.2; s.scene.add(b, can)
  const pk = model('papas'); pk.scale.setScalar(0.62); pk.position.set(-0.25, 1.86, 0.02); pk.rotation.set(0.25, 0.3, 0.2)
  const lm = model('limon'); lm.scale.setScalar(0.8); lm.position.set(0.42, 1.55, -0.02); lm.rotation.z = -0.2; s.scene.add(pk, lm)
  let fly: { o: THREE.Object3D; t: number }[] = [], sq = 0
  return {
    ...s,
    drop(id) { const o = model(id); o.scale.multiplyScalar(id.startsWith('pz') ? 0.4 : 0.6); o.position.set(0, 5, 0); s.scene.add(o); fly.push({ o, t: 0 }) },
    resize(a) { frame(s.camera, a, 4.2, 3.5, V(0.25, 1.32, 0), 0.15) },
    update(dt, t, p) {
      sq = damp(sq, 0, 8, dt); b.scale.set(1.12 + sq * 0.6, 1.12 - sq, 1.12 + sq * 0.6); b.rotation.y = 0.22 + (p.over ? p.x * 0.25 : 0); can.rotation.y = 0.2 + (p.over ? p.x * 0.4 : 0)
      fly = fly.filter(f => { f.t += dt; f.o.position.y = 5 - 9 * f.t * f.t; f.o.rotation.y += dt * 3; if (f.o.position.y < 1) { s.scene.remove(f.o); sq = 0.07; return false } return true })
    },
  }
}

/* ---------- 6. Letras que se tumban ---------- */
export interface LettersView extends View { reset(): void }
export function lettersScene(): LettersView {
  const s = makeScene(22, 0.34, 7), world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0), allowSleep: true })
  world.defaultContactMaterial.friction = 0.4; world.defaultContactMaterial.restitution = 0.25
  const wall = (x: number, z: number, ry: number) => { const w = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); w.position.set(x, 0, z); w.quaternion.setFromEuler(0, ry, 0); world.addBody(w); return w }
  const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(floor)
  wall(0, -1.5, 0); wall(0, 2.1, Math.PI); const L = wall(-5.6, 0, Math.PI / 2), R = wall(5.6, 0, -Math.PI / 2)
  const all: { w: THREE.Object3D; body: CANNON.Body; home: [number, number, number, number] }[] = []
  const add = (o: THREE.Object3D, mass: number, home: [number, number, number, number], k = 1, round = false) => { const h = new THREE.Group(); h.add(o); h.scale.setScalar(k); const { w, body, sz } = bodyFor(h, mass, round); body.sleepSpeedLimit = 0.25; home[1] += sz.y / 2; all.push({ w, body, home }); s.scene.add(w); world.addBody(body) }
  const name = [...BRAND.name.toUpperCase()].filter(c => c !== ' ').slice(0, 9), W0 = 7.4, gap = 0.1, H = name.length < 5 ? 2.5 : 2.15
  const raw = name.map(c => letter(c, 1, 1).w), k0 = Math.min((W0 - gap * (name.length - 1)) / raw.reduce((a, b) => a + b, 0), 3)
  let lx = -(raw.reduce((a, b) => a + b * k0, 0) + gap * (name.length - 1)) / 2; const mid: number[] = []
  name.forEach((c, i) => { const w = raw[i] * k0; add(letter(c, k0, H).obj, 5, [lx + w / 2, 0, 0, 0]); mid.push(lx + w / 2); lx += w + gap })
  add(model('balde'), 1.6, [-4.72, 0, 0.2, 0.2], 0.8); add(model('doble'), 1.4, [-3.35, 0, 1.25, 0], 0.62); add(model('limon'), 0.9, [-0.95, 0, 0.98, 0.1], 0.85); add(model('nugget1'), 0.5, [0.35, 0, 1.05, 0], 0.75, true); add(model('nugget1'), 0.5, [0.95, 0, 0.95, 2], 0.7, true)
  add(model('papas'), 1, [2.2, 0, 1.2, 0.2], 0.72); add(model('crocante'), 1.4, [4.7, 0, 0.3, 0], 0.7); add(model('cola'), 0.9, [3.6, 0, 1.2, 0.2], 0.85); add(model('donaChoco'), 0.6, [mid[1] ?? 0, H, 0, 0], 0.7); add(model('donaFresa'), 0.6, [mid[mid.length - 2] ?? 0, H, 0, 0], 0.7)
  const finger = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.5), allowSleep: false }); finger.position.set(0, -20, 0); world.addBody(finger)
  const reset = () => all.forEach(({ body, home }, i) => { body.position.set(home[0], home[1] + (calm ? 0 : 0.02 + (i % 4) * 0.25), home[2]); body.quaternion.setFromEuler(0, home[3], 0); body.velocity.setZero(); body.angularVelocity.setZero(); body.wakeUp() }); reset()
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), -0.35), h = V(0, 0, 0); let on = false
  return {
    ...s, reset,
    resize(a) { const W = a < 1 ? 9.6 : 11.8; frame(s.camera, a, W, 4.7, V(0, a < 1 ? 1.3 : 1.55, 0), 0.13); const lim = a < 1 ? 5.4 : 5.6; L.position.x = -lim; R.position.x = lim },
    update(dt, t, p) {
      if (p.over) {
        ray.setFromCamera(new THREE.Vector2(p.x, -p.y), s.camera)
        if (ray.ray.intersectPlane(plane, h)) {
          const y = Math.max(0.5, h.y)
          if (!on) { finger.position.set(h.x, y, 3.2); on = true }
          const k = 1 / Math.max(dt, 0.012), c = (v: number) => THREE.MathUtils.clamp(v, -16, 16)
          finger.velocity.set(c((h.x - finger.position.x) * k * 0.4), c((y - finger.position.y) * k * 0.4), c((0.35 - finger.position.z) * k * 0.12))
          if (finger.velocity.length() > 0.6) all.forEach(i => i.body.wakeUp())
        }
      } else if (on) { finger.position.set(0, -20, 0); finger.velocity.setZero(); on = false }
      world.step(1 / 60, dt, 3); all.forEach(i => sync(i.w, i.body))
    },
  }
}
