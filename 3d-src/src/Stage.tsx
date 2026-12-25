import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { draw, gl, warm, type Pointer, type View } from './three/stage'

type Live = { view: View; cv: HTMLCanvasElement; p: Pointer; t: number }
const live = new Set<Live>()
let raf = 0, last = 0, slow = 0
export let quality = 1
const watchers = new Set<() => void>()
function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = now - last; last = now
  if (!document.hidden) {
    for (const l of live) { l.t += dt; l.view.update(dt, l.t, l.p); draw(l.view, l.cv) }
    // Si el equipo no llega a ~35 fps, baja la resolución interna en vez de trabarse
    slow = raw > 28 && raw < 400 ? slow + 1 : Math.max(0, slow - 2)
    if (slow > 40 && quality > 0.5) { quality -= 0.2; slow = 0; watchers.forEach(f => f()) }
  }
  raf = live.size ? requestAnimationFrame(loop) : 0
}
const start = (l: Live) => { live.add(l); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }

export interface StageHooks<T extends View> { down?(v: T, x: number, y: number): boolean | void; move?(v: T, x: number, y: number): void; up?(v: T): void; tap?(v: T): void }
/** Lienzo de una escena 3D: se crea al acercarse, solo se dibuja mientras se ve y cae a una imagen si no hay WebGL. */
export function Stage<T extends View>({ make, view, hooks, label, fallback, style, onReady }: { make: () => T; view?: RefObject<T | null>; hooks?: StageHooks<T>; label: string; fallback: string; style?: CSSProperties; onReady?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), hk = useRef(hooks); hk.current = hooks
  const dead = gl() === null
  useEffect(() => {
    if (dead) { onReady?.(); return }
    const cv = ref.current!; let l: Live | null = null, ok = false, seen = false, gone = false
    const size = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75) * quality, w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d)
      if (!w || !h || !r) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } l?.view.resize(w / h); if (l && ok) draw(l.view, cv)
    }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (e.isIntersecting) { if (!l) { const v = make(); l = { view: v, cv, p: { x: 0, y: 0, over: false }, t: 0 }; if (view) (view as { current: T | null }).current = v; size(); void warm(v).then(() => { if (gone) return; ok = true; if (seen && l) start(l); requestAnimationFrame(() => onReady?.()) }) } else if (ok) start(l) } else if (l) live.delete(l)
    }, { rootMargin: '15% 0px' })
    io.observe(cv); const ro = new ResizeObserver(size); ro.observe(cv); watchers.add(size)
    const xy = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1] as const }
    const zone = cv.parentElement!; let grab = false, from: [number, number] | null = null, off = 0
    const see = (e: PointerEvent) => { if (!l) return; const [x, y] = xy(e); l.p.x = x; l.p.y = y; l.p.over = Math.abs(x) <= 1 && Math.abs(y) <= 1; if (grab) hk.current?.move?.(l.view as T, x, y) }
    const hold = (e: PointerEvent) => { if (!l || !hk.current?.down) return; const [x, y] = xy(e); if (hk.current.down(l.view as T, x, y)) { grab = true; try { zone.setPointerCapture(e.pointerId) } catch { /* el gesto ya terminó */ } } }
    const mv = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || grab) return see(e)
      // Con el dedo manda el scroll: la escena solo reacciona a un arrastre claramente horizontal
      if (!from) return
      const dx = Math.abs(e.clientX - from[0]), dy = Math.abs(e.clientY - from[1])
      if (dy > 8 && dy > dx) from = null; else if (dx > 10) { if (!l?.p.over) hold(e); see(e) }
    }
    const out = () => { if (l && !grab) l.p.over = false }
    const dn = (e: PointerEvent) => { if ((e.target as Element).closest('button,a,input')) return; if (e.pointerType === 'mouse') { see(e); hold(e) } else from = [e.clientX, e.clientY] }
    const up = (e: PointerEvent) => {
      const v = l
      if (v && grab) hk.current?.up?.(v.view as T)
      else if (v && from && e.type === 'pointerup' && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 10) {
        hk.current?.tap?.(v.view as T); see(e); from = null; clearTimeout(off); off = window.setTimeout(() => { v.p.over = false }, 260); return
      }
      grab = false; from = null; if (v && e.pointerType !== 'mouse') v.p.over = false
    }
    zone.addEventListener('pointermove', mv); zone.addEventListener('pointerleave', out); zone.addEventListener('pointerdown', dn); zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up)
    return () => { gone = true; io.disconnect(); ro.disconnect(); watchers.delete(size); if (l) live.delete(l); zone.removeEventListener('pointermove', mv); zone.removeEventListener('pointerleave', out); zone.removeEventListener('pointerdown', dn); zone.removeEventListener('pointerup', up); zone.removeEventListener('pointercancel', up) }
  }, [])
  return dead ? <img className="stage flat" src={fallback} alt={label} style={style} /> : <canvas ref={ref} className="stage" role="img" aria-label={label} style={style} />
}
