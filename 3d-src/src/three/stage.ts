import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** Un único renderer WebGL para todo el sitio: cada sección tiene su <canvas> 2D y recibe la imagen por drawImage. */
export interface View {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  update(dt: number, t: number, p: Pointer): void
  resize(aspect: number): void
  dispose?(): void
}
export interface Pointer { x: number; y: number; over: boolean }

let renderer: THREE.WebGLRenderer | null | undefined
let env: THREE.Texture
export function gl() {
  if (renderer === undefined) {
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.86
      renderer.setClearColor(0, 0); renderer.setScissorTest(true); renderer.debug.checkShaderErrors = false
      env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture
    } catch { renderer = null }
  }
  return renderer
}
export function makeScene(fov = 26, shadow = 0.34, area = 5) {
  gl()
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.62
  const key = new THREE.DirectionalLight('#fff0d8', 3.1); key.position.set(-4.5, 7, 5); key.castShadow = true
  key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5
  Object.assign(key.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.5, far: 26 })
  const rim = new THREE.DirectionalLight('#ffd9b0', 1.1); rim.position.set(5, 3, -4)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2a0508', opacity: shadow })); ground.receiveShadow = true
  scene.add(key, key.target, rim, ground)
  return { scene, camera: new THREE.PerspectiveCamera(fov, 1, 0.1, 80), key, ground }
}
/** Aleja la cámara hasta que una caja W×H centrada en target quepa completa. */
export function frame(cam: THREE.PerspectiveCamera, aspect: number, W: number, H: number, target: THREE.Vector3, elev = 0.16) {
  const t = Math.tan((cam.fov * Math.PI) / 360), d = Math.max(H / 2 / t, W / 2 / (t * aspect))
  cam.aspect = aspect; cam.position.set(target.x, target.y + Math.sin(elev) * d, target.z + Math.cos(elev) * d)
  cam.lookAt(target); cam.updateProjectionMatrix()
}
/** Compila los shaders en paralelo para no congelar la página en el primer cuadro. */
export const warm = (v: View) => Promise.race([gl()?.compileAsync(v.scene, v.camera), new Promise(r => setTimeout(r, 6000))]).catch(() => {})
let bw = 0, bh = 0
export function draw(view: View, out: HTMLCanvasElement) {
  const r = gl(); if (!r) return
  const w = out.width, h = out.height; if (!w || !h) return
  if (w > bw || h > bh) { bw = Math.max(w, bw); bh = Math.max(h, bh); r.setPixelRatio(1); r.setSize(bw, bh, false) }
  r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(view.scene, view.camera)
  const c = out.getContext('2d')!; c.clearRect(0, 0, w, h); c.drawImage(r.domElement, 0, bh - h, w, h, 0, 0, w, h)
}
