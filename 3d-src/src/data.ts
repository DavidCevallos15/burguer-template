const urls = import.meta.glob('./sprites/*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
export const img = (id: string) => urls[`./sprites/${id}.webp`]

export interface Item { id: string; name: string; desc: string; g: number; price: number; model: string; veg?: boolean; parts?: [string, number][] }
const I = (id: string, name: string, desc: string, g: number, price: number, model = id, veg = false): Item => ({ id, name, desc, g, price, model, veg })
export const LAYERS: [name: string, g: number, note: string][] = [
  ['Corona', 54, 'Con ajonjolí. Horneada cada mañana, brillada con mantequilla.'], ['Lechuga', 14, 'Entra fría. Por eso suena.'], ['Kétchup', 14, 'De la casa: tomate, panela y un golpe de ají.'], ['Tomate', 46, 'Corte grueso. Nada de rodajas transparentes.'],
  ['Cebolla blanca', 18, 'Cruda y en aros, para que muerda de vuelta.'], ['Pepinillos', 14, 'Siete, contados.'], ['Más cheddar', 20, 'Porque una lámina se quedó sola.'], ['Más carne', 112, 'La segunda. Igual de seria que la primera.'],
  ['Cheddar fundido', 20, 'Se rinde sobre la parrilla, no en el plato.'], ['Carne a la brasa', 112, 'Molida gruesa, sellada a fuego vivo.'], ['Base tostada', 52, 'Tostada en mantequilla: aguanta hasta el final.'],
]
const doble = LAYERS.reduce((a, l) => a + l[1], 0)
const base: Item[] = [
  I('doble', 'La Doble', 'Dos carnes a la brasa, doble cheddar, tomate y pepinillos.', doble, 6.5), I('simple', 'La Simple', 'Una carne gruesa, cheddar, lechuga y mayonesa.', 340, 4.9),
  I('crocante', 'La Morada', 'Pollo crocante, col morada y pepinillos.', 330, 5.5), I('huerta', 'La Huerta', 'Torta de garbanzo, queso blanco y mucha lechuga.', 290, 4.5, 'huerta', true),
  I('torre', 'La Torre', 'Doble carne, tocino, cebolla morada y pan brioche.', 460, 7.25), I('bbq', 'La Ahumada', 'Tocino, cheddar, cebolla y salsa ahumada.', 420, 6.25),
  I('papas', 'Barco de papas', 'Fritas dos veces, con sal en grano.', 180, 2.5, 'papas', true), I('cono', 'Cono al paso', 'Con cheddar y tocino, para una sola mano.', 230, 3.25), I('queso', 'Papas con todo', 'Bañadas en cheddar y con trocitos de tocino.', 320, 3.9),
  I('ajo', 'Ajo y hierbas', 'Mantequilla de ajo y perejil fresco.', 280, 3.75, 'ajo', true), I('gajos', 'Gajos rústicos', 'Con cáscara, dorados por fuera.', 260, 3.25, 'gajos', true), I('camote', 'Camote', 'Crocante por fuera, dulce por dentro.', 200, 2.95, 'camote', true),
  I('balde', 'Balde de pollo', 'Presas crocantes, empanizadas a mano.', 520, 8.9), I('alitas', 'Alitas', 'Doble empanizado, muy crujientes.', 260, 5.25), I('nuggets', 'Nuggets', 'Nueve bocados de pechuga.', 220, 4.25), I('dips', 'Tres salsas', 'Kétchup, cheddar y mayonesa de ajo.', 90, 1.25, 'dips', true),
  I('cola', 'Cola', 'Lata bien fría.', 340, 1.5, 'cola', true), I('limon', 'Limón', 'Lata bien fría, con más gas.', 340, 1.5, 'limon', true), I('donaChoco', 'Dona de chocolate', 'Glaseado oscuro y grageas.', 110, 1.95, 'donaChoco', true), I('donaFresa', 'Dona de fresa', 'Glaseado de fresa y grageas.', 110, 1.95, 'donaFresa', true), I('batido', 'Batido de fresa', 'Con crema y cereza.', 380, 3.5, 'batido', true),
  I('porcion', 'Porción de pizza', 'Pepperoni y albahaca.', 150, 2.25), I('pzRueda', 'La Rueda', 'Pepperoni de borde a borde, mozzarella y albahaca. Agárrala y gírala.', 860, 9.9), I('pzBlanca', 'La Blanca', 'Sin tomate: mozzarella, champiñones y albahaca. Agárrala y gírala.', 800, 9.5, 'pzBlanca', true), I('pzFilo', 'Filo Quemado', 'Borde ampollado al horno, salami picante y mozzarella. Agárrala y gírala.', 880, 10.5),
]
const byId = new Map(base.map(i => [i.id, i]))
const C = (id: string, name: string, desc: string, price: number, model: string, parts: [string, number][]): Item => ({ id, name, desc, price, model, parts, g: parts.reduce((a, [p, n]) => a + byId.get(p)!.g * n, 0) })
const combos: Item[] = [
  C('cDoble', 'Combo Doble', 'Dos carnes, un barco de papas y una cola fría.', 8.9, 'doble', [['doble', 1], ['papas', 1], ['cola', 1]]),
  C('cRueda', 'Combo Rueda', 'Pizza de pepperoni, dos latas y tres salsas.', 11.9, 'pzRueda', [['pzRueda', 1], ['cola', 1], ['limon', 1], ['dips', 1]]),
  C('cCrocante', 'Combo Crocante', 'Balde de pollo, nuggets, papas y cola.', 13.9, 'balde', [['balde', 1], ['nuggets', 1], ['papas', 1], ['cola', 1]]),
  C('cTodo', 'Combo Todo', 'Pizza, hamburguesa, nuggets, papas, cola y dona.', 21.9, 'torre', [['pzRueda', 1], ['doble', 1], ['nuggets', 1], ['papas', 1], ['cola', 1], ['donaChoco', 1]]),
  C('cPareja', 'Para dos', 'Dos simples, dos colas y papas al medio.', 12.9, 'simple', [['simple', 2], ['papas', 1], ['cola', 2]]),
  C('cDulce', 'Algo dulce', 'Dos donas y un batido de fresa.', 5.9, 'batido', [['donaChoco', 1], ['donaFresa', 1], ['batido', 1]]),
  C('oTurno', 'Doble Turno', 'Dos dobles y un barco de papas.', 12.5, 'doble', [['doble', 2], ['papas', 1]]),
  C('oBlanca', 'Noche Blanca', 'La Blanca con una cola y una de limón.', 9.9, 'pzBlanca', [['pzBlanca', 1], ['cola', 1], ['limon', 1]]),
  C('oCrujido', 'Puro Crujido', 'Balde, alitas y tres salsas.', 11.9, 'balde', [['balde', 1], ['alitas', 1], ['dips', 1]]),
  C('oDulce', 'Hora Dulce', 'Tres donas y un batido de fresa.', 6.9, 'donaFresa', [['donaFresa', 2], ['donaChoco', 1], ['batido', 1]]),
  C('oTorre', 'Torre Alta', 'La Torre, camote y una cola.', 8.9, 'torre', [['torre', 1], ['camote', 1], ['cola', 1]]),
]
combos.forEach(c => byId.set(c.id, c))
export const item = (id: string) => byId.get(id)!
export const full = (c: Item) => (c.parts ?? []).reduce((a, [p, n]) => a + item(p).price * n, 0)
export const money = (n: number) => '$' + n.toFixed(2)
export const grams = (n: number) => n.toLocaleString('es-EC').replace(/\s/g, '.') + ' g'

export const HERO = [
  { id: 'cDoble', key: 'doble', word: 'DOBLE', tab: 'Doble', bg: '#d1200f', ink: '#ffe2b0', fg: '#fff3dc' }, { id: 'cRueda', key: 'rueda', word: 'RUEDA', tab: 'Rueda', bg: '#0c7443', ink: '#ffcf33', fg: '#fff3dc' },
  { id: 'cCrocante', key: 'crocante', word: 'CRUJE', tab: 'Crocante', bg: '#f3a312', ink: '#b81c0c', fg: '#3a0c1c' }, { id: 'cTodo', key: 'todo', word: 'TODO', tab: 'Todo', bg: '#f0917d', ink: '#a3160a', fg: '#3a0c1c' },
]
export const BOOK = [
  { t: 'Combos', s: 'Todo en una bandeja, y más barato junto.', bg: '#d1200f', ink: '#ffe2b0', burst: '#f3a312', art: 'doble', ids: ['cDoble', 'cRueda', 'cCrocante', 'cTodo'] },
  { t: 'Hambur-guesas', s: 'A la brasa y armadas a mano.', bg: '#f0917d', ink: '#7d0f12', burst: '#ffe2b0', art: 'torre', ids: ['doble', 'simple', 'crocante', 'huerta', 'torre'] },
  { t: 'Pizzas', s: 'Horno fuerte, poca paciencia.', bg: '#0c7443', ink: '#ffcf33', burst: '#ffe2b0', art: 'pzRueda', ids: ['pzRueda', 'pzBlanca', 'pzFilo', 'porcion'] },
  { t: 'Pollo y papas', s: 'Se fríe cuando lo pides.', bg: '#f3a312', ink: '#7d0f12', burst: '#fff3dc', art: 'balde', ids: ['balde', 'alitas', 'nuggets', 'papas', 'dips'] },
  { t: 'Frío y dulce', s: 'Para apagar el incendio.', bg: '#126a96', ink: '#ffe2b0', burst: '#f0917d', art: 'batido', ids: ['cola', 'limon', 'batido', 'donaChoco', 'donaFresa'] },
]
export const RANGE = [
  { t: 'Hamburguesas', art: 'doble', bg: '#f0917d', ids: ['torre', 'simple', 'crocante', 'huerta', 'bbq', 'doble'] },
  { t: 'Papas', art: 'papas', bg: '#f3a312', ids: ['cono', 'queso', 'ajo', 'gajos', 'papas', 'camote'] },
  { t: 'Combos', art: 'balde', bg: '#0c7443', ids: ['cDoble', 'cPareja', 'cRueda', 'cCrocante', 'cDulce', 'cTodo'] },
]
export const TRAY = ['doble', 'porcion', 'papas', 'balde', 'alitas', 'nuggets', 'cola', 'dips', 'donaChoco']
export const PIZZAS = ['pzRueda', 'pzBlanca', 'pzFilo']
export const OFFERS = [
  { id: 'oTurno', w: ['DOBLE', 'TURNO'], bg: '#d1200f', ink: '#ffe2b0', fg: '#fff3dc', art: [['doble', 70, 20, 29], ['doble', 46, 15, 36], ['papas', 34, 13, 22]] },
  { id: 'oBlanca', w: ['NOCHE', 'BLANCA'], bg: '#0c7443', ink: '#ffcf33', fg: '#fff3dc', art: [['pzBlanca', 50, 10, 48], ['cola', 34, 16, 17], ['limon', 43, 14, 17]] },
  { id: 'oCrujido', w: ['PURO', 'CRUJIDO'], bg: '#f3a312', ink: '#a3160a', fg: '#3a0c1c', art: [['balde', 56, 10, 42], ['alitas', 36, 15, 27], ['dips', 80, 13, 16]] },
  { id: 'oDulce', w: ['HORA', 'DULCE'], bg: '#126a96', ink: '#ffb3a3', fg: '#fff3dc', art: [['batido', 66, 12, 34], ['donaFresa', 38, 17, 28], ['donaChoco', 54, 14, 22]] },
  { id: 'oTorre', w: ['TORRE', 'ALTA'], bg: '#f0917d', ink: '#8d1009', fg: '#3a0c1c', art: [['torre', 50, 14, 38], ['cola', 82, 15, 15], ['camote', 35, 14, 22]] },
] as { id: string; w: string[]; bg: string; ink: string; fg: string; art: [string, number, number, number][] }[]
export const BITES = [
  { m: 'macro1', t: 'A dos manos.', s: 'si la sueltas, pierdes el turno.', id: 'doble', bg: '#126a96' }, { m: 'macro2', t: 'Estira y verás.', s: 'el queso llega antes que tú.', id: 'pzRueda', bg: '#a3160a' },
  { m: 'macro3', t: 'Cruje fuerte.', s: 'se escucha desde la otra mesa.', id: 'nuggets', bg: '#0c7443' }, { m: 'macro4', t: 'Abre grande.', s: 'mide más de lo que parece.', id: 'torre', bg: '#3a0c1c' },
  { m: 'macro5', t: '¿Tenedor? No.', s: 'se come con los dedos, y se nota.', id: 'queso', bg: '#c4400c' }, { m: 'macro6', t: 'Deja sitio.', s: 'siempre cabe una más.', id: 'donaFresa', bg: '#126a96' },
]
