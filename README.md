# La Costa SRL — landing y catálogo mayorista

Sitio estático (HTML + Tailwind por CDN + JS vanilla). Sin build. Misma estructura que `rocksport`.

- `index.html` — landing (banner, marcas, categorías, destacados, contacto)
- `catalogo.html` — catálogo (filtros: categoría, marca, género/edad, búsqueda; 12 productos por página, una tarjeta por color)
- `producto.html?cod=<código>` — ficha: colores, talles con cantidades y consulta por WhatsApp
- `assets/js/api.js` — **configuración (`LC`)** + cliente de la API de productos + reglas de categorías
- `assets/js/layout.js` — header, footer y WhatsApp flotante

## Identidad (tomada de lacostasrl.com.py)
Rojo `#9f1814` como color de marca, azul marino `#111827`/`#0b1220` y crema `#fff1e6` de acento. Bordes redondeados 18 px, tipografía del sistema. Logo blanco en `assets/img/logo.svg` (siempre sobre fondo rojo u oscuro).

## Datos
Vienen de la API mayorista (Supabase, protegida con contraseña): stock y precios reales de La Costa S.R.L. y On Brand&Trade. El navegador **nunca** llama a Supabase: pasa por la función `api/mayorista.js`, que guarda la contraseña en el servidor (caché de 5 min en el CDN).

Variables de entorno (ver `.env.example`): `SUPABASE_ANON_KEY` y `API_MAYORISTA_PW` (y opcional `SUPABASE_URL`). En Vercel: *Settings → Environment Variables*. En local: copiar `.env.example` a `.env` y completar.

Probar en local: `node dev-server.js` y abrir http://localhost:5501 (sirve los estáticos y la función; `python -m http.server` ya no sirve porque no ejecuta `/api`).

## Publicar en Vercel
Proyecto estático, sin build: importar el repo en Vercel con *Framework Preset: Other*, sin comando de build y con la raíz como directorio de salida. `vercel.json` ya trae los encabezados.

## Estilos (Tailwind)

El CSS de Tailwind está compilado en `assets/css/tailwind.css` (se sube al repositorio; Vercel no compila nada).
Si agregás o cambiás clases de Tailwind en los HTML o en `assets/js`, o editás `tailwind.config.js`, ejecutá:

```
npm install      # solo la primera vez
npm run build:css
```
