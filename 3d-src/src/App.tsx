import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BRAND } from './brand'
import { BITES, BOOK, full, grams, HERO, img, item, LAYERS, money, OFFERS, PIZZAS, RANGE, TRAY } from './data'
import { pop, setSound } from './sound'
import { Stage } from './Stage'
import { model, type PizzaKind } from './three/food'
import { bagScene, calm, heroScene, layersScene, lettersScene, pizzaScene, scaleScene, type BagView, type LayersView, type LettersView, type PizzaView, type ScaleView } from './three/scenes'

type Cart = Record<string, number>
const Ctx = createContext<{ cart: Cart; add(id: string, n?: number): void; clear(): void }>({ cart: {}, add() {}, clear() {} })
const useCart = () => useContext(Ctx)
const css = (o: Record<string, string | number>) => o as CSSProperties
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })

/** Número que rueda hasta su valor. */
function Roll({ n, f }: { n: number; f: (n: number) => string }) {
  const [v, set] = useState(n), cur = useRef(n)
  useEffect(() => {
    if (calm) { cur.current = n; set(n); return }
    let r = 0; const a = cur.current, t0 = performance.now()
    const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - k) ** 3; cur.current = a + (n - a) * e; set(cur.current); if (k < 1) r = requestAnimationFrame(step) }
    r = requestAnimationFrame(step); return () => cancelAnimationFrame(r)
  }, [n])
  return <>{f(v)}</>
}
const Logo = ({ sub = true }: { sub?: boolean }) => <span className="logo"><b>{BRAND.name}</b>{sub && <i>{BRAND.tagline}</i>}</span>
const Add = ({ id, children = 'Agregar al pedido', className = '' }: { id: string; children?: ReactNode; className?: string }) => {
  const { add } = useCart(), [ok, set] = useState(false), t = useRef(0)
  return <button className={'btn ' + className} onClick={() => { add(id); set(true); clearTimeout(t.current); t.current = window.setTimeout(() => set(false), 1100) }}>{ok ? 'Agregado' : children}</button>
}

/* ---------- navegación ---------- */
const NAV = [['capas', 'Capas', 'doble', 'Once capas, una por una'], ['carta', 'Carta', 'balde', 'Todo lo que sale de cocina'], ['gama', 'Gama', 'papas', 'Hamburguesas, papas, combos'], ['balanza', 'Balanza', 'cola', 'Arma tu bandeja por peso'], ['pizza', 'Pizza', 'pzRueda', 'Gírala y estira el queso'], ['ofertas', 'Ofertas', 'torre', 'Cinco para arrancar'], ['mordiscos', 'Mordiscos', 'donaFresa', 'De cerca, muy de cerca']]
function Nav() {
  const { cart } = useCart(), [on, setOn] = useState(''), [snd, setSnd] = useState(false), bar = useRef<HTMLElement>(null)
  const g = Object.entries(cart).reduce((a, [i, n]) => a + item(i).g * n, 0)
  useEffect(() => {
    const all = [...document.querySelectorAll<HTMLElement>('section[id]')]; let raf = 0
    const see = () => { raf = 0; const y = innerHeight * 0.45; setOn(all.find(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y })?.id ?? '') }
    const f = () => { raf ||= requestAnimationFrame(see) }
    f(); addEventListener('scroll', f, { passive: true }); return () => { removeEventListener('scroll', f); cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => { const b = bar.current, a = b?.querySelector<HTMLElement>('.on'); if (b && a) b.scrollTo({ left: a.offsetLeft - b.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }) }, [on])
  return <header className="nav">
    <a className="brand" href="#inicio" aria-label={BRAND.name + ', ir al inicio'}><Logo /></a>
    <nav ref={bar} aria-label="Secciones">{NAV.map(([id, t, m, s]) => <a key={id} href={'#' + id} className={'tab' + (on === id ? ' on' : '')}><span className="peek" aria-hidden="true"><img src={img(m)} alt="" loading="lazy" /><small>{s}</small></span>{t}</a>)}</nav>
    <button className="snd" aria-pressed={snd} aria-label={snd ? 'Silenciar' : 'Activar sonido'} onClick={() => { setSound(!snd); setSnd(!snd); setTimeout(() => pop(440), 60) }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{snd ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg></button>
    <a className="tab bill" href="#pedido" key={g ? 'g' + g : '0'}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 12V6.5" strokeLinecap="round" transform={`rotate(${Math.min(330, (g / 12000) * 360)} 12 12)`} /></svg>{g ? <Roll n={g} f={n => grams(Math.round(n))} /> : 'Pedido'}</a>
  </header>
}

/* ---------- 1 ---------- */
function Hero({ onReady }: { onReady(): void }) {
  const ref = useRef<HTMLDivElement>(null), [i, set] = useState(0)
  const to = (k: number) => ref.current?.scrollTo({ left: ((k + HERO.length) % HERO.length) * ref.current.clientWidth, behavior: calm ? 'auto' : 'smooth' })
  return <section id="inicio" className="hero" onKeyDown={e => { if (e.key === 'ArrowRight') to(i + 1); if (e.key === 'ArrowLeft') to(i - 1) }}>
    <h1 className="sr">{BRAND.name}: {BRAND.about}</h1>
    <div className="track" ref={ref} tabIndex={0} aria-label="Combos" onScroll={e => set(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
      {HERO.map((h, k) => { const c = item(h.id); return <article key={h.id} className="slide sun" style={css({ '--bg': h.bg, '--w': h.ink, color: h.fg })}>
        <div className="word" aria-hidden="true"><span style={css({ '--n': h.word.length })}>{h.word}</span></div>
        <Stage make={() => heroScene(h.key)} label={c.desc} fallback={img(c.model)} onReady={k ? undefined : onReady} />
        <div className="info"><div><strong className="big">{grams(c.g)}</strong><p><b>{c.name}.</b> {c.desc}</p></div><div className="buy"><strong className="big">{money(c.price)}</strong><Add id={h.id} /></div></div>
      </article> })}
    </div>
    <div className="dots" style={{ color: HERO[i].fg }}><button aria-label="Anterior" onClick={() => to(i - 1)}>←</button>{HERO.map((h, k) => <button key={h.id} className={k === i ? 'on' : ''} aria-current={k === i} onClick={() => to(k)}>{h.tab}</button>)}<button aria-label="Siguiente" onClick={() => to(i + 1)}>→</button></div>
  </section>
}

/* ---------- 2 ---------- */
function Layers() {
  const box = useRef<HTMLElement>(null), view = useRef<LayersView>(null), [i, set] = useState(0), last = useRef(0)
  const pinH = () => (box.current!.firstElementChild as HTMLElement).offsetHeight
  const left = useMemo(() => LAYERS.map((_, k) => LAYERS.slice(k).reduce((a, l) => a + l[1], 0)), [])
  useEffect(() => {
    const f = () => { const b = box.current!; const r = b.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - pinH()))) * (LAYERS.length - 1), k = Math.round(p); view.current?.progress(p); if (k !== last.current) { last.current = k; set(k); pop(200 + k * 24, 0.08) } }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  const jump = (k: number) => { const b = box.current!; scrollTo({ top: b.offsetTop + (k / (LAYERS.length - 1)) * (b.offsetHeight - pinH()), behavior: calm ? 'auto' : 'smooth' }) }
  return <section id="capas" className="layers" ref={box}><div className="pin sun" style={css({ '--bg': '#ee9a86' })}>
    <div className="weight" aria-hidden="true"><Roll n={left[i]} f={n => Math.round(n) + ' g'} /></div>
    <Stage make={layersScene} view={view} label="Hamburguesa doble que se desarma capa por capa" fallback={img('doble')} />
    <div className="say"><h2>Once capas. Ni una de relleno.</h2><p><b>{LAYERS[i][0]}.</b> {LAYERS[i][2]}</p></div>
    <ol className="stack">{LAYERS.map((l, k) => <li key={l[0]}><button className={k === i ? 'on' : k < i ? 'gone' : ''} aria-current={k === i} onClick={() => jump(k)}><span>{l[0]}</span><span>{l[1]} g</span></button></li>)}</ol>
  </div></section>
}

/* ---------- 3 ---------- */
const Cover = ({ i }: { i: number }) => { const b = BOOK[i]; return <div className="page cover" style={css({ background: b.bg, color: b.ink })}><h3>{b.t.split('-').map((s, k) => <span key={k}>{s}{k ? '' : b.t.includes('-') ? <wbr /> : ''}</span>)}</h3><div className="art" style={css({ '--burst': b.burst })}><img src={img(b.art)} alt="" loading="lazy" /></div><p>{b.s}</p></div> }
function Dishes({ i }: { i: number }) {
  const { cart, add } = useCart()
  return <div className="page list"><p className="hint"><span>Toca un plato para agregarlo</span><b>{i + 1}</b></p><ul>{BOOK[i].ids.map(id => { const d = item(id); return <li key={id}><button onClick={() => add(id)}><span className="th"><img src={img(d.model)} alt="" loading="lazy" />{cart[id] ? <em>{cart[id]}</em> : null}</span><span className="tx"><b>{d.name}{d.veg && <abbr title="Vegetariano">V</abbr>}</b><small>{d.desc.replace(' Agárrala y gírala.', '')}</small></span><span className="pr"><b>{money(d.price)}</b><small>{grams(d.g)}</small></span></button></li> })}</ul></div>
}
function Book() {
  const tabs = useRef<HTMLDivElement>(null), [i, set] = useState(0), [flip, setFlip] = useState<{ to: number; dir: 1 | -1 } | null>(null)
  const to = (k: number) => { k = (k + BOOK.length) % BOOK.length; if (k === i || flip) return; pop(180, 0.16, 'triangle'); if (calm || innerWidth < 800) return set(k); setFlip({ to: k, dir: k > i ? 1 : -1 }) }
  useEffect(() => { const b = tabs.current, a = b?.querySelector<HTMLElement>('.on'); if (b && a) b.scrollTo({ left: a.offsetLeft - b.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }) }, [i, flip])
  const L = flip ? (flip.dir > 0 ? i : flip.to) : i, R = flip ? (flip.dir > 0 ? flip.to : i) : i
  return <section id="carta" className="menu"><h2 className="sr">Carta</h2>
    <img className="prop a" src={img('papas')} alt="" loading="lazy" /><img className="prop b" src={img('pzFilo')} alt="" loading="lazy" /><img className="prop c" src={img('cola')} alt="" loading="lazy" /><img className="prop d" src={img('nugget1')} alt="" loading="lazy" />
    <div className="book"><Cover i={L} /><Dishes i={R} />
      {flip && <div className={'leaf ' + (flip.dir > 0 ? 'fwd' : 'back')} onAnimationEnd={e => { if (e.target === e.currentTarget) { set(flip.to); setFlip(null) } }} aria-hidden="true"><div className="face"><Dishes i={flip.dir > 0 ? i : flip.to} /></div><div className="face rear"><Cover i={flip.dir > 0 ? flip.to : i} /></div></div>}
    </div>
    <div className="dots" ref={tabs}><button aria-label="Página anterior" onClick={() => to(i - 1)}>←</button>{BOOK.map((b, k) => <button key={b.t} className={k === (flip?.to ?? i) ? 'on' : ''} aria-current={k === i} onClick={() => to(k)}>{b.t.replace('-', '')}</button>)}<button aria-label="Página siguiente" onClick={() => to(i + 1)}>→</button></div>
  </section>
}

/* ---------- 4 ---------- */
const CARD = [['#d1200f', '#fff3dc'], ['#fff3dc', '#3a0c1c'], ['#3a0c1c', '#fff3dc'], ['#fff3dc', '#3a0c1c'], ['#fff3dc', '#3a0c1c'], ['#ffd98a', '#3a0c1c']]
function Range() {
  const [i, set] = useState(1), { add } = useCart(), r = RANGE[i]
  return <section id="gama" className="range sun" style={css({ '--bg': r.bg, color: r.bg === '#0c7443' ? '#fff3dc' : '#3a0c1c' })}>
    <div className="head"><h2 className="sr">Gama</h2><div className="tabs" role="tablist">{RANGE.map((x, k) => <button key={x.t} role="tab" aria-selected={k === i} onClick={() => set(k)}>{k === i && <img src={img(x.art)} alt="" />}{x.t}</button>)}</div><p>Seis de cada una. Toca el más y se va a tu pedido.</p></div>
    <div className="bento" key={i}>{r.ids.map((id, k) => { const d = item(id); return <article key={id} style={css({ background: CARD[k][0], color: CARD[k][1], '--d': k })}><img src={img(d.model)} alt="" /><div><h3>{d.name}</h3>{(k === 0 || k === 5) && <p>{d.desc}</p>}<footer><b>{money(d.price)}</b><small>{grams(d.g)}</small></footer></div><button className="plus" aria-label={'Agregar ' + d.name} onClick={() => add(id)}>+</button></article> })}</div>
  </section>
}

/* ---------- 5 ---------- */
function Tray() {
  const view = useRef<ScaleView>(null), [on, set] = useState<string[]>([]), { add } = useCart()
  const g = on.reduce((a, i) => a + item(i).g, 0), p = on.reduce((a, i) => a + item(i).price, 0)
  const key = [...on].sort().join(), deal = HERO.map(h => item(h.id)).find(c => c.parts!.flatMap(([i, n]) => Array(n).fill(i)).sort().join() === key)
  useEffect(() => view.current?.weight(g), [g])
  const fullTray = on.length >= 12
  return <section id="balanza" className="tray sun" style={css({ '--bg': '#f3a312' })}>
    <Stage make={() => scaleScene(() => pop(150, 0.14, 'triangle'))} view={view} label={`Balanza con ${grams(g)}`} fallback={img('doble')} />
    <div className="left"><h2>Apila sin miedo.</h2><p>Toca algo y cae en el plato. La balanza habla sola.</p>
      <div className="keys">{TRAY.map(id => { const d = item(id); return <button key={id} disabled={fullTray} onClick={() => { view.current?.drop(d.model === 'pzRueda' ? 'porcion' : d.model); set(s => [...s, id]) }}><img src={img(d.model)} alt="" /><span>{d.name.replace('Barco de papas', 'Papas').replace('Porción de pizza', 'Porción').replace('Balde de pollo', 'Balde').replace('Dona de chocolate', 'Dona')}</span><b>{money(d.price)}</b></button> })}</div></div>
    <div className="read" aria-live="polite"><strong className="big"><Roll n={g} f={n => grams(Math.round(n))} /></strong>
      <p>{!on.length ? 'Todavía no hay nada en el plato.' : deal ? <><b>Eso es un {deal.name}.</b> Ahorras {money(p - deal.price)}.</> : fullTray ? 'No cabe nada más.' : `${on.length} ${on.length === 1 ? 'cosa' : 'cosas'} en el plato.`}</p>
      <div className="tot">{deal && <s>{money(p)}</s>}<strong className="big">{money(deal ? deal.price : p)}</strong></div>
      <div className="acts"><button className="link" disabled={!on.length} onClick={() => { view.current?.clear(); set([]) }}>Vaciar</button><button className="btn dark" disabled={!on.length} onClick={() => { deal ? add(deal.id) : on.forEach(i => add(i)); view.current?.clear(); set([]) }}>Agregar todo</button></div></div>
  </section>
}

/* ---------- 6 ---------- */
function Pizza() {
  const [id, set] = useState('pzRueda'), view = useRef<PizzaView>(null), cm = useRef<HTMLElement>(null), fill = useRef<HTMLElement>(null), { add } = useCart(), d = item(id)
  return <section id="pizza" className="pizza" style={css({ '--bg': '#0c8049' })}>
    <Stage key={id} make={() => pizzaScene(id.slice(2).toLowerCase() as PizzaKind, n => { if (cm.current) cm.current.textContent = String(n); if (fill.current) fill.current.style.transform = `scaleY(${n / 42})` })} view={view} label={`${d.name}: arrastra para girarla o tócala para jalar una porción`} fallback={img(d.model)} style={{ cursor: 'grab' }}
      hooks={{ down: (v, x, y) => !!v.down(x, y), move: (v, x, y) => v.move(x, y), tap: v => v.pull(), up: v => { v.up(); pop(240, 0.18) } }} />
    <div className="left"><h2>{d.name}</h2><p>{d.desc}</p></div>
    <div className="ruler"><div><strong className="big"><b ref={cm}>0</b><small>cm</small></strong><span>de queso<span className="more">, y contando</span></span><button className="link" onClick={() => view.current?.pull()}>Jalar una porción</button></div><i aria-hidden="true"><em ref={fill} /></i></div>
    <div className="pick">{PIZZAS.map(p => <button key={p} aria-pressed={p === id} onClick={() => set(p)}><img src={img(p)} alt="" /><span>{item(p).name}</span></button>)}</div>
    <div className="buy"><strong className="big">{money(d.price)}</strong><button className="btn" onClick={() => { view.current?.pull(); add(id) }}>Agregar esta pizza</button></div>
  </section>
}

/* ---------- 7 ---------- */
function Poster({ i, top }: { i: number; top?: ReactNode }) {
  const o = OFFERS[i], d = item(o.id)
  return <div className="poster sun" style={css({ '--bg': o.bg, '--w': o.ink, color: o.fg })}>
    <h3 aria-label={d.name}>{o.w.map(w => <span key={w} style={css({ '--n': w.length })}>{w}</span>)}</h3>
    <div className="arts">{o.art.map(([m, x, y, w], k) => <img key={k} src={img(m)} alt="" loading="lazy" style={{ left: x + '%', bottom: y + '%', width: w + '%' }} />)}</div>
    <div className="tag"><s>{money(full(d))}</s><strong className="big">{money(d.price)}</strong></div>
    <div className="foot"><h4>{d.name}</h4><p>{d.desc} <b>Te quedas con {money(full(d) - d.price)}.</b></p></div>{top}</div>
}
function Offers() {
  const [i, set] = useState(0), [torn, tear] = useState<{ i: number; k: number } | null>(null)
  const to = (k: number) => { k = (k + OFFERS.length) % OFFERS.length; if (k === i) return; pop(700, 0.2, 'sawtooth'); if (!calm) tear({ i, k: Date.now() }); set(k) }
  return <section id="ofertas" className="offers"><h2 className="sr">Ofertas</h2>
    <Poster i={i} key={i} top={<Add id={OFFERS[i].id}>Agregar oferta</Add>} />
    {torn && <div key={torn.k} className="torn" aria-hidden="true" onAnimationEnd={() => tear(null)}><Poster i={torn.i} /></div>}
    <button className="rip" onClick={() => to(i + 1)}>Arráncala</button>
    <div className="nums">{OFFERS.map((o, k) => <button key={o.id} style={{ background: o.bg, color: o.fg }} aria-label={'Oferta ' + (k + 1) + ': ' + item(o.id).name} aria-current={k === i} onClick={() => to(k)}>{k + 1}</button>)}</div>
  </section>
}

/* ---------- 8 ---------- */
function Bites() {
  const [i, set] = useState(0), [st, setSt] = useState({ n: 0, faces: [0, 1, 1, 1], o: 14 }), b = BITES[i], x0 = useRef<number | null>(null)
  const to = (k: number, o = 14) => { k = (k + BITES.length) % BITES.length; if (k === i) return; set(k); pop(260, 0.2, 'triangle'); setSt(s => { const n = s.n + 1, f = [...s.faces]; f[n % 4] = k; return { n, faces: f, o } }) }
  return <section id="mordiscos" className="bites sun" style={css({ '--bg': b.bg })}>
    <div className="say"><h2>{b.t}</h2><p><b>{item(b.id).name}:</b> {b.s}</p>
      <div className="mini">{BITES.map((x, k) => <button key={x.m} aria-label={x.t} aria-current={k === i} onClick={() => to(k)}><img src={img(x.m)} alt="" loading="lazy" /></button>)}</div>
      <small>Toca un bloque y gira toda la pared. También puedes deslizar.</small>
      <div className="buy"><strong className="big">{money(item(b.id).price)}</strong><Add id={b.id} /></div></div>
    <div className="wall" role="img" aria-label={'Foto de cerca: ' + item(b.id).name} onPointerDown={e => { x0.current = e.clientX }} onPointerUp={e => { const dx = e.clientX - (x0.current ?? e.clientX); const o = Number((e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k ?? 14); to(i + (dx > 40 ? -1 : 1), o) }}>
      {Array.from({ length: 30 }, (_, k) => { const x = k % 6, y = (k / 6) | 0, d = Math.hypot(x - (st.o % 6), y - ((st.o / 6) | 0)); return <div key={k} data-k={k} className="cube"><div style={css({ transform: `translateZ(calc(var(--h) * -1)) rotateX(${st.n * 90}deg)`, transitionDelay: d * 70 + 'ms' })}>{st.faces.map((m, f) => <span key={f} style={{ transform: `rotateX(${f * -90}deg) translateZ(var(--h))`, backgroundImage: `url(${img(BITES[m].m)})`, backgroundPosition: `${x * 20}% ${y * 25}%` }} />)}</div></div> })}
    </div>
  </section>
}

/* ---------- 9 y 10 ---------- */
function Order() {
  const { cart, add, clear } = useCart(), view = useRef<BagView>(null)
  const [how, setHow] = useState<'envio' | 'retiro'>('envio'), [ph, setPh] = useState<'cart' | 'pack' | 'done'>('cart'), [k, setK] = useState(0), [err, setErr] = useState<Record<string, string>>({}), [no, setNo] = useState(0)
  const rows = Object.entries(cart).map(([id, n]) => ({ d: item(id), n })), g = rows.reduce((a, r) => a + r.d.g * r.n, 0), tot = rows.reduce((a, r) => a + r.d.price * r.n, 0)
  useEffect(() => {
    if (ph !== 'pack') return
    if (k >= rows.length) { const t = setTimeout(() => setPh('done'), 600); return () => clearTimeout(t) }
    const t = setTimeout(() => { view.current?.drop(rows[k].d.model); pop(300 + k * 30); setK(k + 1) }, k ? 480 : 700); return () => clearTimeout(t)
  }, [ph, k])
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? '').trim(), er: Record<string, string> = {}
    if (v('nombre').length < 2) er.nombre = 'Escribe tu nombre.'; if (v('tel').replace(/\D/g, '').length < 7) er.tel = 'Escribe un teléfono de al menos 7 dígitos.'; if (how === 'envio' && v('dir').length < 5) er.dir = 'Escribe la dirección de entrega.'
    setErr(er); const first = Object.keys(er)[0]; if (first) return document.getElementById('f-' + first)?.focus()
    setNo(100 + Math.floor(Math.random() * 900)); setK(0); setPh('pack')
  }
  const field = (n: string, l: string, p: object) => <label htmlFor={'f-' + n}>{l}<input id={'f-' + n} name={n} aria-invalid={!!err[n]} {...p} />{err[n] && <em>{err[n]}</em>}</label>
  return <section id="pedido" className={'order sun ' + ph} style={css({ '--bg': '#c81a0b' })}>
    <div className="bagbox"><Stage make={bagScene} view={view} label="Funda de papel con tu pedido" fallback={img('balde')} />{ph === 'done' && <span className="stamp">Listo<br />#{no}</span>}</div>
    <div className="ticket"><div className="paper"><div className="top"><Logo /><span>{ph === 'cart' ? 'Tu pedido' : 'Pedido ' + no}</span></div>
      {ph !== 'cart' && <h2>{ph === 'pack' ? 'Empacando.' : 'Todo adentro.'}</h2>}
      {!rows.length ? <div className="empty"><h2>Tu funda está vacía.</h2><p>Empieza por lo seguro: dos carnes, papas y una cola.</p><Add id="cDoble">Agregar Combo Doble</Add></div>
        : <ul>{rows.map(({ d, n }, i) => <li key={d.id}>{ph === 'cart' ? <img src={img(d.model)} alt="" /> : <input type="checkbox" checked={i < k} readOnly tabIndex={-1} aria-label={d.name + ' empacado'} />}<span><b>{ph === 'cart' ? d.name : (n > 1 ? n + ' × ' : '') + d.name}</b>{ph === 'cart' && <small>{grams(d.g * n)}</small>}</span>{ph === 'cart' && <span className="qty"><button aria-label={'Quitar un ' + d.name} onClick={() => add(d.id, -1)}>−</button>{n}<button aria-label={'Sumar un ' + d.name} onClick={() => add(d.id)}>+</button></span>}<b className="m">{money(d.price * n)}</b></li>)}</ul>}
      {!!rows.length && <div className="sum"><span>{grams(g)} de comida</span><strong className="big">{money(tot)}</strong></div>}
      {ph === 'done' && <div className="end"><p>Esto es una demo: no hay una cocina conectada, así que no se envió ni se cobró nada.</p><button className="btn red" onClick={() => { clear(); setPh('cart'); setK(0) }}>Nuevo pedido</button></div>}
    </div></div>
    {ph === 'cart' && <form onSubmit={send} noValidate><h2>¿Dónde aterriza?</h2><div className="seg" role="group" aria-label="Entrega"><button type="button" aria-pressed={how === 'envio'} onClick={() => setHow('envio')}>Tráemelo</button><button type="button" aria-pressed={how === 'retiro'} onClick={() => setHow('retiro')}>Yo lo retiro</button></div>
      {field('nombre', 'Nombre', { autoComplete: 'name' })}{field('tel', 'Teléfono', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}{how === 'envio' && field('dir', 'Dirección', { autoComplete: 'street-address' })}
      <button className="btn" disabled={!rows.length}>{rows.length ? `Hacer pedido, ${money(tot)}` : 'Agrega algo primero'}</button></form>}
  </section>
}

function Foot() {
  const view = useRef<LettersView>(null)
  return <footer className="end-page sun" style={css({ '--bg': '#ecc682' })}>
    <Stage make={lettersScene} view={view} label={`Las letras ${BRAND.name} y comida que puedes empujar con el cursor`} fallback={img('balde')} />
    <div className="cols"><div><h2>Dale, túmbalo todo.</h2><button className="link" onClick={() => view.current?.reset()}>Volver a ordenar</button></div>
      <nav aria-label="Pie de página">{NAV.map(n => <a key={n[0]} href={'#' + n[0]}>{n[1]}</a>)}</nav>
      <p><b>Abierto todos los días</b><br />De 11 de la mañana a 2 de la madrugada<br /><small>Plantilla de muestra: precios y horarios ficticios.</small></p>
      <button className="btn red" onClick={() => go('pedido')}>Pedir ahora</button></div>
  </footer>
}

// El pedido sobrevive a una recarga accidental (en el celular es fácil jalar la página hacia abajo)
const saved = (): Cart => { try { const c = JSON.parse(sessionStorage.getItem('pedido') ?? '{}') as Cart; return Object.fromEntries(Object.entries(c).filter(([i, n]) => item(i) && n > 0)) } catch { return {} } }

export function App() {
  const [cart, set] = useState<Cart>(saved), [ready, setReady] = useState(false), [fonts, setFonts] = useState(false)
  const add = useCallback((id: string, n = 1) => { pop(n > 0 ? 520 : 260); set(c => { const q = (c[id] ?? 0) + n, { [id]: _, ...r } = c; return q > 0 ? { ...c, [id]: q } : r }) }, [])
  useEffect(() => { try { sessionStorage.setItem('pedido', JSON.stringify(cart)) } catch { /* modo privado */ } }, [cart])
  const ctx = useMemo(() => ({ cart, add, clear: () => set({}) }), [cart, add])
  useEffect(() => {
    // Las etiquetas de latas, funda y balde se pintan con la fuente: hay que tenerla antes de crear texturas
    const t = setTimeout(() => setFonts(true), 2500)
    Promise.all([document.fonts.load('40px "Bowlby One"', BRAND.name), new Promise(r => setTimeout(r, calm ? 0 : 700))]).finally(() => { clearTimeout(t); setFonts(true) })
  }, [])
  useEffect(() => {
    if (!ready) return
    // Modela el resto en tiempos muertos para que los combos siguientes entren sin saltos
    const q = ['limon', 'dips', 'pzRueda', 'balde', 'nuggets', 'donaChoco', 'porcion', 'alitas', 'crocante', 'donaFresa', 'pzFilo', 'pzBlanca'], idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200))
    const next = () => { const id = q.shift(); if (id) { model(id); idle(next) } }; idle(next)
  }, [ready])
  return <Ctx.Provider value={ctx}>
    {fonts && <><Nav /><main><Hero onReady={() => setTimeout(() => setReady(true), 60)} /><Layers /><Book /><Range /><Tray /><Pizza /><Offers /><Bites /><Order /></main><Foot /></>}
    <div className={'load' + (ready ? ' bye' : '')} aria-hidden={ready}><Logo />{Array.from({ length: 14 }, (_, i) => <i key={i} style={css({ '--a': i * 26 + 'deg', '--c': ['#d1200f', '#f3a312', '#3f8f1f', '#3a0c1c'][i % 4], '--r': i % 3 ? '50%' : '3px', '--l': 90 + (i % 4) * 34 + 'px' })} />)}</div>
  </Ctx.Provider>
}
