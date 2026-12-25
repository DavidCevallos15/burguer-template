# burguer-template

Template de landing **animada** para hamburgueserías / fast food. Sin marca: se personaliza cambiando textos, colores y placeholders. HTML + CSS + JS vanilla, **sin dependencias ni build**.

| Página | Archivo | Secciones |
|---|---|---|
| Inicio | `index.html` | Hero, top clásico, experiencia, video/mordida, cada capa, para llevar, siente el cambio, contacto, footer |
| Menú | `menu.html` | Hero oscuro, carta con 6 cards (quick details + carrito), CTA, footer |
| Ingredientes | `ingredientes.html` | Hero foto, de la granja al mordisco (burger que se arma con scroll), ingredientes sobre ruta, footer |

## Versión 3D

Hay una segunda plantilla, en 3D e interactiva, servida en `/3d/`. El build está en `3d/` y el código en [`3d-src/`](3d-src/README.md) (React, TypeScript, Vite, three.js). No comparte archivos con la versión HTML.

## Correr en local

```bash
npx serve .          # o: python3 -m http.server 5173
```

Deploy: arrastra la carpeta a Vercel / Netlify o úsala como Azure Static Web App (no requiere build).

## Estructura

```
index.html · menu.html · ingredientes.html
assets/
  burger.css     # tokens, componentes, keyframes, responsive, reduced-motion
  burger-fx.js   # motor de animación (scroll, parallax, cursor, reveals)
  app.js         # UI: menú overlay, carrito, formulario
```

## Animaciones incluidas

| Efecto | Técnica |
|---|---|
| Preloader con burger rebotando + arcos que se levantan | CSS `@keyframes` |
| Transición de entrada en subpáginas (arcos que bajan) | CSS `@keyframes` |
| Hero: letras pop escalonadas, burger que cae con blur, wordmark que sube | CSS `@keyframes` + `nth-child` |
| Estela de ingredientes detrás del cursor | `burger-fx.js` (lerp encadenado + `<polyline>`) |
| Ojos que siguen al cursor, parpadeo, manos saludando | JS + CSS |
| Reveal on-view (palabras, pop, tilt) | `IntersectionObserver` → `[data-in]` |
| Parallax de ingredientes / fotos | `data-py`, `data-px`, `data-pr`, `data-ps` |
| Personaje que emerge, burger que se arma/explota | `data-progress` → `--prog` / `--pin` en CSS |
| Avión / tomate recorriendo una ruta SVG | `data-follow="<id del path>"` |
| Olas animadas entre secciones, ruta punteada en marcha | CSS |
| Menú fullscreen con reveal circular | `clip-path` + `[data-open]` |
| Cards: hover con quick details, + al carrito con bump | CSS + `app.js` |
| Footer: wordmark gigante con ingredientes cayendo | CSS `@keyframes` |

Todo anima solo `transform`, `opacity`, `clip-path` y propiedades individuales (`translate`, `rotate`, `scale`). Respeta `prefers-reduced-motion` y desactiva el cursor custom en pantallas táctiles.

## API de atributos (`burger-fx.js`)

| Atributo | Efecto |
|---|---|
| `data-scene` | Ancla de parallax para sus hijos |
| `data-reveal="up\|pop\|tilt\|words"` | Entrada al hacer scroll (`words` anima cada `.wd`) |
| `data-py` / `data-px` (px) | Desplazamiento vertical / horizontal según scroll |
| `data-pr` (deg) / `data-ps` (factor) | Rotación / escala según scroll |
| `data-progress` | Expone `--prog` (0→1) y `--pin` (smoothstep) para usar en CSS |
| `data-follow="pathId"` (+ `data-spin`) | Recorre el `<path>` según el `--prog` del contenedor |
| `data-pupil="9"` | Pupila que sigue al cursor (radio en px) |

## Personalizar

1. **Marca:** busca `Marca` y `[Marca]` en los HTML.
2. **Colores y fuentes:** tokens en `:root` de `assets/burger.css` (`--red`, `--cream`, `--yellow`, `--mustard`, `--f-display`…).
3. **Imágenes:** cada `.ph` es un placeholder con etiqueta de lo que va ahí. Reemplázalo por `<img>` / `<video muted loop playsinline>` dentro del mismo contenedor. Las hamburguesas `.cb` son CSS puro y se pueden cambiar por PNG sin fondo.
4. **Datos:** precios `[$0.00]`, kcal `[000]`, dirección, horario y redes están entre corchetes.
5. **Formulario:** `app.js` solo muestra el mensaje de enviado; conéctalo a tu backend o a un servicio de formularios.
