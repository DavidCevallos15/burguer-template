let ctx: AudioContext | null = null, on = false
export const setSound = (v: boolean) => { on = v; if (v) { try { ctx ??= new AudioContext(); void ctx.resume() } catch { on = false } } }
/** Golpecitos sintetizados: no hay archivos de audio. */
export function pop(f = 320, len = 0.12, type: OscillatorType = 'sine') {
  if (!on || !ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + len)
  g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len)
}
