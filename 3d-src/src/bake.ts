import '@fontsource/bowlby-one/latin-400.css'
import { BRAND } from './brand'
import * as THREE from 'three'
import { MODELS, model, at } from './three/food'
import { draw, frame, makeScene, type View } from './three/stage'
const cv = document.createElement('canvas'); document.body.append(cv)
const shot = (objs: THREE.Object3D[], w: number, h: number, elev: number, ry: number, bg?: string, q = 0.86, zoom?: { W: number; t: [number, number, number] }) => {
  const s = makeScene(24, 0.3, 3.4); s.key.position.set(-1.6, 9, 3.2); const g = new THREE.Group(); g.add(...objs); g.rotation.y = ry; s.scene.add(g); g.updateMatrixWorld(true)
  const b = new THREE.Box3().setFromObject(g, true), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3())
  if (zoom) frame(s.camera, w / h, zoom.W, zoom.W * h / w, new THREE.Vector3(...zoom.t), elev)
  else frame(s.camera, w / h, sz.x * 1.14 + 0.25, sz.y * Math.cos(elev) + sz.z * Math.sin(elev) * 1.05 + 0.25, c, elev)
  cv.width = w; cv.height = h; draw({ ...s, update() {}, resize() {} } as View, cv)
  if (bg) { const x = cv.getContext('2d')!; x.globalCompositeOperation = 'destination-over'; x.fillStyle = bg; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over' }
  return cv.toDataURL('image/webp', q)
}
const EL: Record<string, number> = { pzRueda: 0.95, pzBlanca: 0.95, pzFilo: 0.95, porcion: 0.8, donaChoco: 0.62, donaFresa: 0.62, papas: 0.36, queso: 0.42, ajo: 0.42, gajos: 0.4, camote: 0.36, nuggets: 0.35, alitas: 0.4, dips: 0.5 }
const RY: Record<string, number> = { papas: 0.35, queso: -0.3, ajo: 0.35, gajos: -0.35, camote: 0.3 }

;(window as any).run = async (only?: string[]) => {
  await document.fonts.load('40px "Bowlby One"', BRAND.name)
  const out: Record<string, string> = {}
  for (const id of Object.keys(MODELS)) if (!only || only.includes(id)) out[id] = shot([model(id)], 520, 520, EL[id] ?? 0.14, RY[id] ?? 0)
  const M: [string, () => THREE.Object3D[], string, number, number, [number, number, number]][] = [
    ['macro1', () => [model('doble')], '#d52a1a', 0.08, 1.75, [0.15, 0.82, 0]],
    ['macro2', () => [model('pzRueda')], '#0f7a4a', 0.95, 1.9, [0.25, 0.1, 0.35]],
    ['macro3', () => [model('nuggets'), at(model('ketchup'), 0.95, 0, 0.75)], '#f5a81c', 0.3, 1.75, [0.25, 0.42, 0.2]],
    ['macro4', () => [model('torre')], '#1477a6', 0.05, 1.8, [-0.1, 0.95, 0]],
    ['macro5', () => [model('queso')], '#3a0c1c', 0.5, 1.6, [0, 0.72, 0]],
    ['macro6', () => [model('donaFresa'), at(model('donaChoco'), 0.75, 0, -0.75)], '#f29a86', 0.55, 1.5, [0.1, 0.25, 0]],
  ]
  for (const [k, mk, bg, e, W, t] of M) if (!only || only.includes(k)) out[k] = shot(mk(), 900, 750, e, 0, bg, 0.84, { W, t })
  return out
}
