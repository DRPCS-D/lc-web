# La Costa SRL — landing y catálogo mayorista

Sitio estático (HTML + Tailwind por CDN + JS vanilla). Sin build. Misma estructura que `rocksport`.

- `index.html` — landing (banner, marcas, categorías, destacados, contacto)
- `catalogo.html` — catálogo (filtros: categoría, marca, género/edad, búsqueda; 24 por página)
- `producto.html?cod=<código>` — ficha: colores, talles con cantidades y consulta por WhatsApp
- `assets/js/api.js` — **configuración (`LC`)** + cliente de la API de productos + reglas de categorías
- `assets/js/layout.js` — header, footer y WhatsApp flotante

## Identidad (tomada de lacostasrl.com.py)
Rojo `#9f1814` como color de marca, azul marino `#111827`/`#0b1220` y crema `#fff1e6` de acento. Bordes redondeados 18 px, tipografía del sistema. Logo blanco en `assets/img/logo.svg` (siempre sobre fondo rojo u oscuro).

## Datos
Vienen de la API de solo lectura "Catálogo Productos" (Supabase, clave pública). **No trae precios mayoristas**: el sitio muestra "Precio mayorista: consultar" y cotiza por WhatsApp.
`LC.sucursales` en `api.js` decide qué stock se muestra (`[]` = todas las sucursales del sistema).

Probar en local: `python -m http.server 5501` y abrir http://localhost:5501

El sitio está marcado `noindex` (meta, `robots.txt`, `vercel.json`) hasta decidir publicarlo.

## Publicar en Vercel
Proyecto estático, sin build: importar el repo en Vercel con *Framework Preset: Other*, sin comando de build y con la raíz como directorio de salida. `vercel.json` ya trae los encabezados.

**Antes de apuntar el dominio definitivo** hay que quitar el `noindex`: la etiqueta `<meta name="robots">` de los 3 HTML, el encabezado `X-Robots-Tag` de `vercel.json` y el `Disallow: /` de `robots.txt` (reemplazarlo por `Allow: /`).
