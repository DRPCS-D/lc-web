# Plan: configuración en base de datos y panel `/admin`

Objetivo: sacar del código las reglas que hoy filtran y agrupan el catálogo (stock mínimo, sin foto, subgrupos ocultos, categorías, tipos, banners) y poder verlas y cambiarlas desde un panel, sin tocar archivos ni volver a desplegar.

## 1. Alcance

**Entra en el panel**

| Configuración | Dónde está hoy |
|---|---|
| Stock mínimo por color (calzados 6, resto 4) | `stockMinimo` en `assets/js/api.js` |
| Ocultar colores sin foto | `porColor` en `api.js` |
| Subgrupos ocultos (MKT, MUESTRA, EQUIPO INFORMATICO…) | `LC.ocultar` |
| Subgrupo → categoría (Calzados, Ropa, Accesorios, Deportes interna) | `CAT_REGLAS` (expresiones regulares) |
| Tipos (Social, Casual, Escolar, Deportes) y sus subgrupos | `TIPOS` |
| "Nuevos ingresos": cuántos y máximo por marca | `home.js` (8 y 2) |
| Banners de la portada | `BANNERS` en `home.js` |
| Marcas destacadas de la cinta | `MARCAS` en `home.js` |
| Mensajes de WhatsApp y teléfono | `LC` en `api.js` |

**No entra:** productos, precios y stock. Siguen viniendo de la API mayorista, que es del sistema de la empresa. El panel solo guarda reglas sobre esos datos.

## 2. Arquitectura

```
Navegador ──► /api/config (Vercel, caché 60 s) ──► Supabase (proyecto propio, solo lectura)
Navegador ──► /api/mayorista (ya existe)        ──► Supabase de productos (sistema)
/admin     ──► Supabase Auth + tablas de config (escritura, solo administradores)
```

- **Proyecto Supabase propio** para la web. No se escribe nada en la base de productos del sistema.
- **Lectura pública** de la configuración a través de `/api/config`, que devuelve un único JSON armado y lo guarda en caché. La web no queda más lenta ni depende de Supabase en cada visita.
- **Copia por defecto** en el código (`assets/js/config.default.js`). Si `/api/config` falla, la web usa esa copia y sigue funcionando igual que hoy.
- **Escritura solo desde `/admin`**, con login. La clave `service_role` nunca llega al navegador.

## 3. Modelo de datos

Los nombres de subgrupo, categoría y tipo se guardan tal cual vienen de la API (sin tildes, mayúsculas).

| Tabla | Columnas principales | Uso |
|---|---|---|
| `config` | `clave` (pk), `valor` (jsonb), `actualizado_en`, `actualizado_por` | Valores sueltos: `stock_minimo`, `ocultar_sin_foto`, `nuevos`, `whatsapp`… |
| `categorias` | `clave` (pk), `etiqueta`, `orden`, `en_filtro` (bool) | Calzados, Ropa, Accesorios; `deporte` y `otros` con `en_filtro = false` |
| `subgrupos` | `nombre` (pk), `categoria` (fk), `oculto` (bool), `nota`, `visto_en` | Un renglón por subgrupo de la API: a qué categoría va y si se oculta |
| `tipos` | `clave` (pk), `etiqueta`, `orden`, `activo` | Social, Casual, Escolar, Deportes |
| `tipo_subgrupos` | `tipo` (fk), `subgrupo` (fk) | Qué subgrupos agrupa cada tipo |
| `stock_minimo` | `categoria` (fk, null = resto), `minimo` (int) | 6 para calzados, 4 para el resto |
| `banners` | `id`, `imagen`, `alt`, `href`, `orden`, `activo`, `desde`, `hasta` | Carrusel de la portada (imágenes en Supabase Storage) |
| `marcas_cinta` | `marca`, `orden`, `activo` | Cinta de logos bajo el banner (orden por arrastre) |
| `marcas_grilla` | `marca`, `orden`, `activo` | «Nuestras marcas» de la portada y de /empresa, independiente de la cinta |
| `admins` | `email` (pk), `rol` | Quién puede entrar al panel |
| `auditoria` | `id`, `tabla`, `accion`, `antes` (jsonb), `despues` (jsonb), `usuario`, `fecha` | Historial de cambios, lo llena un trigger |

**Cambio de enfoque importante:** hoy las categorías salen de expresiones regulares sobre el nombre del subgrupo. En la base pasa a una tabla `subgrupos` donde se asigna cada uno a mano. Es más fácil de entender y de editar en un panel, y cuando aparece un subgrupo nuevo en la API se detecta solo y queda como **"Sin asignar"** hasta que alguien lo clasifique.

### Seguridad (RLS)
- `select` público (rol `anon`) en las tablas de configuración. No contienen nada sensible.
- `insert`/`update`/`delete` solo para usuarios autenticados cuyo email esté en `admins`.
- `auditoria` y `admins` sin lectura pública.

## 4. Cambios en la web

1. `api/config.js`: arma el JSON y lo cachea (`s-maxage=60, stale-while-revalidate=300`).
2. `api.js`: pide la configuración una vez al iniciar (`cargarConfig()`), con la copia por defecto como respaldo, y reemplaza las constantes `LC.ocultar`, `CAT_REGLAS`, `TIPOS`, `stockMinimo`, etc.
3. `home.js`: lee banners, marcas y parámetros de "Nuevos ingresos" desde la configuración.
4. El catálogo, el menú y los filtros siguen funcionando igual para el visitante.

## 5. Panel `/admin`

Página estática en `/admin`, con `noindex`, fuera de `robots.txt` y sin enlaces desde el sitio. Login con correo y clave de Supabase Auth (opcional: autenticación de dos pasos).

**Pantallas**
1. **Resumen (solo lectura, es el primer entregable).** Lista todas las reglas vigentes: mínimos, sin foto, subgrupos ocultos, categorías, tipos. Con un botón "Auditar catálogo" que recorre la API y muestra cuántos productos y colores afecta cada regla (cuántos se ocultan por stock bajo, cuántos por falta de foto).
2. **Subgrupos.** Tabla con todos los subgrupos: categoría, oculto, tipos a los que pertenece, cantidad de productos. Avisa los nuevos "Sin asignar".
3. **Tipos y categorías.** Crear, renombrar, ordenar y asignar subgrupos.
4. **Reglas de visibilidad.** Stock mínimo por categoría, ocultar sin foto, parámetros de "Nuevos ingresos".
5. **Portada.** Banners (subir imagen, enlace, fechas de vigencia, orden) y marcas de la cinta.
6. **Mensajes y contacto.** Teléfono y textos de WhatsApp.
7. **Historial.** Quién cambió qué y cuándo, con botón "Restaurar este valor".

**Reglas del panel:** confirmar antes de guardar, mostrar "Vista previa" del efecto (cuántos productos cambian) y no permitir dejar un subgrupo sin categoría ni vaciar un tipo sin avisar.

## 6. Fases

| Fase | Contenido | Resultado verificable |
|---|---|---|
| 0 | Crear el proyecto Supabase y las tablas con RLS | Tablas creadas y `select` público probado |
| 1 | Cargar la configuración actual del código (subgrupos con su categoría, tipos, mínimos) | La base replica lo que hace hoy la web |
| 2 | `api/config.js` y que `api.js` lea de ahí con respaldo | El sitio se ve y filtra igual que antes; con la base caída sigue andando |
| 3 | `/admin` de solo lectura: login y pantalla Resumen con auditoría | Ves todos los filtros y cuánto afectan |
| 4 | Edición: subgrupos, tipos, mínimos y portada, con historial | Un cambio en el panel se ve en la web en ~1 minuto |
| 5 | Banners con subida de imágenes, vigencia y marcas de la cinta | Se cambia el banner sin tocar código |

Cada fase se puede subir sola y no rompe la anterior.

## 7. Riesgos y cómo se cubren

- **Configuración mal cargada rompe el catálogo.** Confirmación antes de guardar, vista previa del efecto e historial con restauración.
- **La base cae o responde lento.** Caché en Vercel y copia por defecto en el código.
- **Subgrupo nuevo en el sistema.** Se detecta y queda "Sin asignar" visible; mientras tanto aparece solo sin filtro, igual que `VARIOS` hoy.
- **Acceso indebido al panel.** Login, lista de administradores, RLS y claves solo en el servidor.
- **Auditoría lenta.** Recorrer ~1.300 productos son ~14 llamadas de 100; se hace a pedido, con barra de progreso y resultado guardado en caché.

## 8. Decisiones tomadas

1. Administrador: `diagorr@gmail.com` (se pueden sumar más en la tabla `admins`).
2. Autenticación de dos pasos: sí.
3. `VARIOS` y cualquier subgrupo se pueden ocultar o deshabilitar desde el panel (campo `oculto` de `subgrupos`). Hoy `VARIOS` sigue visible solo sin filtros, como hasta ahora.
4. Los banners se suben desde el panel (bucket `banners` de Supabase Storage).
5. Región: São Paulo (`sa-east-1`).

## 9. Estado

- **Fase 0 y 1 hechas (3 de diciembre de 2026):** proyecto Supabase `lacosta-web-config` (id `gfpjwvnblglbgiszcwzn`, São Paulo, organización PatachocaAI, costo $0).
  Tablas creadas con RLS y auditoría, y configuración actual cargada: 97 subgrupos, 4 tipos con 27 asignaciones, stock mínimo, banner de Ramarim, 18 marcas, y el administrador.
  Verificado con la clave pública: lectura de la configuración permitida; `admins`, `auditoria` y escrituras bloqueadas.
- **Fase 2 hecha:** `api/config.js` lee las tablas y la web (`api.js`, `catalogo.js`, `home.js`) usa esa configuración: categorías por subgrupo, subgrupos ocultos, tipos, stock mínimo, ocultar sin foto, parámetros de "Nuevos ingresos", banners y marcas de la cinta. Si la configuración no responde en 3 s o falla, la web usa los valores del código (probado). Un subgrupo que no esté en la tabla se clasifica con las expresiones regulares de respaldo.
  Aún no se leen de la base: el número de WhatsApp (`config.whatsapp`) y los mensajes.
- **Caché:** `/api/config` se guarda 60 s en Vercel y el navegador puede servir hasta ~5 min la versión anterior mientras actualiza; un cambio del panel puede tardar unos minutos en verse.
- **Fase 3 hecha:** `/admin` (noindex y `Disallow` en robots.txt) con ingreso por correo y clave, segundo paso obligatorio (TOTP, se activa en el primer ingreso) y pantalla Resumen de solo lectura: reglas, categorías, tipos, subgrupos, portada, auditoría del catálogo y últimos cambios. La base exige el segundo paso (`es_admin()` pide `aal2` y estar en `admins`).
  Falta crear el usuario `diagorr@gmail.com` en Supabase (Authentication > Users > Add user) y desactivar los registros públicos.
- **Fase 4 hecha:** el panel edita todo con guardado al instante: subgrupos (categoría, oculto, tipos, nota, alta de los «sin asignar»), tipos y categorías (nombre, orden, activo/en filtro, crear y eliminar tipos), reglas (stock mínimo por categoría, sin foto, nuevos ingresos), marcas de la cinta y datos de los banners. Pestaña Historial con «Restaurar» (avisa si el valor ya cambió después). Pendiente: vista previa del efecto de un cambio.
- **Fase 5 hecha:** subida de imágenes de banners al bucket público `banners` (valida tipo WebP/PNG/JPG, máx. 3 MB, ancho mínimo 1200 px y proporción apaisada; permite cambiar la imagen y borra el archivo al eliminar el banner). Pestaña Contacto: el WhatsApp y el teléfono fijo salen de la base (`config.whatsapp`, `config.telefono`) y la web corrige enlaces, pie, carrito y PDF. Los textos de los mensajes de WhatsApp siguen en el código.
- **Marcas:** pestaña Marcas con vista detalle (ventana) por marca, tabla `marcas`: nombre para mostrar, logo (bucket público `marcas`, PNG/WebP/JPG hasta 1 MB), numeración de talles (europea o brasileña) y a qué categorías aplica (por defecto calzados), si va en la portada y en qué orden, y nota interna. La portada muestra el logo en «Nuestras marcas» (sin logo, el nombre en texto) y la ficha aclara la numeración solo en las categorías elegidas.
- **Marcas, ocultar y portada:** cada marca se puede desactivar por completo (interruptor «Marca activa»; columna `marcas.oculta`): la web no muestra sus productos (catálogo, nuevos, destacados, relacionados, ficha) y la quita de los filtros y de la portada. En la ventana de detalle, «Datos» (marca activa, numeración, categorías, nota) y «Portada» (mostrar y orden, nombre visible, logo).
- **Menú del sitio:** sección Menú del panel (tabla `menu_items`: botones principales y submenús con `padre_id`). Cada ítem lleva a un catálogo filtrado (categoría, tipo, género/edad, marca, orden; la URL resultante se muestra al editar) o a un enlace propio; se reordena arrastrando el asa de la izquierda (botones entre sí y submenús dentro de su botón; se guarda al soltar), y se puede ocultar y eliminar. En escritorio los submenús se despliegan al pasar el mouse; en móvil es un acordeón. Si la configuración no responde, la web usa el menú del código (Femenino, Masculino, Infantil, Deportes). Probado: submenú de prueba creado, visible en la web y eliminado.
- **Tipos solo para el menú:** `tipos.en_filtro` (por defecto sí). Con «En el filtro» apagado el tipo no sale en el filtro del catálogo pero sigue sirviendo para los enlaces del menú; «Activo» apagado lo quita por completo.
- **Subgrupos de un tipo:** en Tipos y categorías, el botón «Subgrupos» de cada tipo abre una lista (con buscador, agrupada por categoría) para marcarlos; cada casilla se guarda al instante.
- **Páginas de marcas:** `/empresa` muestra las mismas marcas y logos que «Nuestras marcas» de la portada (las de la cinta, configuradas en Portada). La página nueva `/marcas` (`marcas.html`) lista todas las marcas activas de la API (sin muestras ni las desactivadas), con logo o nombre, por orden alfabético y con buscador. Portada y `/empresa` tienen el botón «Ver todas las marcas»; el pie enlaza a `/marcas`. Las tarjetas salen de `tarjetaMarca()` en `api.js`.
- **Subgrupos de una categoría:** el botón «Subgrupos» de cada categoría abre la lista de todos los subgrupos; marcar uno lo mueve a esa categoría (cada subgrupo tiene una sola).
- **Crear y eliminar categorías:** campo «Nueva categoría» en Tipos y categorías; las creadas se eliminan solo si no tienen subgrupos. Calzados, Ropa, Accesorios y Otros no se eliminan porque el código las usa (reglas de respaldo); la categoría Deportes se eliminó: lo deportivo se llega por el tipo Deportes.
- **Tipos por marca:** el sistema de productos no distingue bien lo deportivo de lo casual dentro de un mismo subgrupo (p. ej. CAMISETA MANGA CORTA). Por eso un tipo puede incluir también **marcas completas** (tabla `tipo_marcas`, con auditoría): un producto entra al tipo si su subgrupo o su marca está marcada. Se elige en el botón «Subgrupos» de cada tipo (sección «Marcas completas»). La API no permite «marca O subgrupo» en una sola consulta, así que el catálogo hace una consulta por los subgrupos del tipo y una por cada marca, y las une sin repetir (`consultasDe` y `crearCursor` en `api.js`). Hoy: Deportes incluye MITCHELL & NESS.
- **Pendiente:** vista previa del efecto de un cambio y, si se quiere, mensajes de WhatsApp editables.
- **Catálogo sin filas incompletas:** al quitar colores sin foto o sin stock, una página podía terminar con una fila a medias antes de «Ver más productos». `catalogo.js` mantiene una reserva: trae de más, muestra solo filas completas según las columnas del momento (2, 3 o 4) y deja el resto para el siguiente «Ver más». Solo al final del catálogo puede quedar una fila incompleta. En la portada, «Nuevos ingresos» y «Destacados» también muestran filas completas (completan con los siguientes productos o recortan la última fila).
- **Orden de la portada:** banner, categorías, nuevos ingresos, destacados (fondo gris), nuestras marcas, por qué La Costa (fondo gris, tarjetas blancas) y cierre. Los fondos alternan blanco y gris.

## Más destacados (portada)
Config `destacados` en la tabla `config` ({marcas:[...], por_marca}). La portada elige al azar, en cada visita, N productos distintos por marca entre sus 30 más vendidos y los intercala. Editable en Admin > Reglas > "Más destacados". Marcas vacías = más vendidos en general.

## Géneros / edad (4 grupos)
El filtro público y el menú usan 4 grupos: Femenino, Masculino, Infantil femenino e Infantil masculino. En la web (api.js, GRUPOS_API) Femenino = FEMENINO + UNISEX; Masculino = MASCULINO + UNISEX; Infantil femenino/masculino incluyen INFANTIL UNISEX y JUNIOR (femenino/masculino/unisex). Enlaces viejos (grupo=INFANTIL, UNISEX, JUNIOR ...) se traducen solos (GRUPOS_ALIAS). El menú del panel ofrece solo esos 4.
