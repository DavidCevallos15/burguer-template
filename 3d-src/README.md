# Template burger 3D (código fuente)

React 19, TypeScript, Vite, three.js y cannon-es. El build sale a `../3d/`, que es lo que sirve Vercel en `/3d/`.

    npm i
    npm run dev      # desarrollo
    npm run build    # typecheck + build a ../3d
    npm run bake     # regenera src/sprites/*.webp desde los modelos 3D (requiere Playwright)

## Personalizar para un cliente

1. `src/brand.ts`: nombre y eslogan. Se aplica al logo, latas, funda, balde, balanza y letras 3D.
2. `src/data.ts`: catálogo, precios, combos, ofertas y colores por sección. Pesos y ahorros se calculan solos.
3. `npm run bake` (las fotos llevan el nombre impreso) y luego `npm run build`.

| Archivo | Qué contiene |
|---|---|
| `src/three/food.ts` | Toda la comida, modelada por código (sin GLB ni fotos) |
| `src/three/scenes.ts` | Hero, capas, balanza, pizza, funda y letras con física |
| `src/three/stage.ts` | Un solo renderer WebGL compartido que copia cada escena a su canvas 2D |
| `src/App.tsx` | Secciones y carrito |

El pedido es una demo: `Order` en `App.tsx` valida el formulario, pero no envía nada. Ahí va la API.
