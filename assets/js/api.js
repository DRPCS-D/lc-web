// Configuración del sitio y cliente de la API mayorista (stock y precios reales de La Costa S.R.L. y On Brand&Trade).
// El navegador NO llama a Supabase: pasa por /api/mayorista (api/mayorista.js), que guarda la contraseña en el servidor.
const LC = {
  nombre: 'La Costa SRL',
  wa: '595983715488',
  telefono: '+595 61 504 285',
  email: 'mkt@lacostasrl.com.py',
  ciudad: 'Ciudad del Este, Paraguay',
  instagram: 'https://www.instagram.com/lacostasrl/',
  facebook: 'https://www.facebook.com/lacostasrlpy/',
  web: 'https://www.lacostasrl.com.py',
  // Subgrupos internos que no se muestran al público.
  ocultar: ['MKT', 'MKT VARIOS', 'MUESTRA', 'EQUIPO INFORMATICO'],
};

const CATEGORIAS = { calzado: 'Calzados', ropa: 'Ropa', accesorio: 'Accesorios', otros: 'Otros' };
// 'otros' (lo que no encaja en ninguna) no se lista como categoría. Lo deportivo se llega por el tipo Deportes.
const CAT_OCULTAS = ['otros'];
// Subgrupo del sistema -> categoría del sitio (por patrón; lo no reconocido cae en "otros").
const CAT_REGLAS = [
  ['calzado', /^(BOTA|SANDALIA|CHAMPION|ZAPATILLA|ZAPATO|CHATITA|FUTBOL (SALON|CAMPO|SUIZO)$|TENIS$|DEPORTIVO|ALPARGATA|CHINELA|PANTUFLA|MOCASIN|BORCEGO|PALMILLA|SUECO)/],
  ['accesorio', /^(BOLSO|CARTERA|BILLETERA|MOCHILA|MORRAL|RI[ÑN]ONERA|CARTUCHERA|LUNCHERA|FUNDA)/],
  ['ropa', /^(CAMISETA|CAMISA|BLUSA|POLO|BUZO|CAMPERA|MOLETON|PULOVER|SUETER|CONJUNTO|SHORT|BERMUDA|PANTALON|JEANS|LEGGINS|POLLERA|ENTERIZO|PIJAMA|BOXERS|ROPA INTERIOR|BRASIER|TRAJE|MEDIA|NATACION$|VESTIDO)/],
  ['accesorio', /^(KEPIS|LENTES|CINTO|LLAVERO|PULSERA|BOTELLA|TERMO|ACCESORIO)/],
];
const subNorm = s => (s || '').trim().toUpperCase();
// Subgrupo -> categoría: primero lo que diga la configuración (panel); si el subgrupo es nuevo, vale el patrón de arriba.
const catDe = sub => { const s = subNorm(sub); if (CONFIG.subCat[s]) return CONFIG.subCat[s]; const r = CAT_REGLAS.find(([, re]) => re.test(s)); return r ? r[0] : 'otros'; };
// Tipos (subcategorías) del catálogo: agrupan subgrupos del sistema bajo un nombre comercial. Para sumar uno, agregar una línea.
// clave: { label, subgrupos: [nombres exactos del subgrupo en la base] }
// cat: suma todos los subgrupos de esa categoría interna; subgrupos: nombres exactos extra.
const TIPOS = {
  deportes: { label: 'Deportes', subgrupos: ['FUTBOL CAMPO', 'FUTBOL SALON', 'FUTBOL SUIZO', 'CHAMPION PADEL', 'SHORT CICLISTA', 'SHORT FUTBOL', 'SHORT VOLLEY'] },
  escolar: { label: 'Escolar', subgrupos: ['CHAMPION ESCOLAR', 'ZAPATO ESCOLAR'] },
  social: { label: 'Social', subgrupos: ['ZAPATO SOCIAL'] },
  casual: { label: 'Casual', subgrupos: ['ZAPATO URBANO', 'CHAMPION URBANO'] },
};
// ---- Menú principal (panel > Menú): enlaces a partir de los filtros del catálogo ----
// Un enlace propio solo puede ser una página del sitio o una dirección http(s); nunca javascript: ni similares.
const enlaceSeguro = u => !/^\/\//.test(String(u || '').trim()) && /^(https?:\/\/[^\s"'<>]+|[\w\-./]+(\?[^\s"'<>#]*)?(#[\w\-]*)?)$/i.test(String(u || '').trim());
function menuHref(it) {
  if (it.enlace) return enlaceSeguro(it.enlace) ? it.enlace.trim() : '#';
  const p = new URLSearchParams();
  if ((it.cats || []).length) p.set('cat', it.cats.join(','));
  if ((it.tipos || []).length) p.set('tipo', it.tipos.join(','));
  if (it.marca) p.set('marca', it.marca);
  if ((it.grupos || []).length) p.set('grupo', it.grupos.join(','));
  if (it.ord) p.set('orden', it.ord);
  const q = p.toString();
  return 'catalogo.html' + (q ? '?' + q : '');
}
function armarMenu(items) {
  const tops = items.filter(m => !m.padre_id);
  return tops.map(t => ({ etiqueta: t.etiqueta, href: menuHref(t), hijos: items.filter(h => h.padre_id === t.id).map(h => ({ etiqueta: h.etiqueta, href: menuHref(h) })) }));
}
// ---- Configuración desde la base (api/config.js). Los valores de arriba son el respaldo si no responde. ----
const CONFIG = { subCat: {}, stockMinimo: { calzado: 6, '*': 4 }, ocultarSinFoto: true, ocultarPrecios: false, sinonimos: [], temporadasOcultas: [], compraDesde: '', compraSinFecha: false, nuevos: { total: 8, por_marca: 2, pool: 100 }, destacados: { marcas: ['VIA MARTE', 'RAMARIM', 'FREE WAY', 'FERRACINI'], por_marca: 2 }, banners: null, marcas: null, tallesMarca: {}, marcasInfo: {}, marcasOcultas: [], menu: null };
function aplicarConfig(c) {
  if (Array.isArray(c.categorias) && c.categorias.length) {
    Object.keys(CATEGORIAS).forEach(k => delete CATEGORIAS[k]);
    c.categorias.forEach(x => { CATEGORIAS[x.clave] = x.etiqueta; });
    CAT_OCULTAS.splice(0, CAT_OCULTAS.length, ...c.categorias.filter(x => !x.en_filtro).map(x => x.clave));
  }
  if (Array.isArray(c.subgrupos) && c.subgrupos.length) {
    CONFIG.subCat = Object.fromEntries(c.subgrupos.map(s => [subNorm(s.nombre), s.categoria]));
    LC.ocultar.splice(0, LC.ocultar.length, ...c.subgrupos.filter(s => s.oculto).map(s => s.nombre));
  }
  if (Array.isArray(c.tipos)) {
    Object.keys(TIPOS).forEach(k => delete TIPOS[k]);
    c.tipos.forEach(t => { TIPOS[t.clave] = { label: t.etiqueta, subgrupos: t.subgrupos, marcas: t.marcas || [], enFiltro: t.en_filtro !== false }; });
  }
  if (c.stock_minimo && Object.keys(c.stock_minimo).length) CONFIG.stockMinimo = c.stock_minimo;
  if (typeof c.ocultar_sin_foto === 'boolean') CONFIG.ocultarSinFoto = c.ocultar_sin_foto;
  CONFIG.ocultarPrecios = c.ocultar_precios === true;
  if (Array.isArray(c.sinonimos)) CONFIG.sinonimos = c.sinonimos;
  if (Array.isArray(c.temporadas_ocultas)) CONFIG.temporadasOcultas = c.temporadas_ocultas;
  if (typeof c.compra_desde === 'string') { CONFIG.compraDesde = c.compra_desde; CONFIG.compraSinFecha = c.compra_sin_fecha === true; }
  if (c.nuevos) CONFIG.nuevos = { ...CONFIG.nuevos, ...c.nuevos };
  if (c.destacados) CONFIG.destacados = { ...CONFIG.destacados, ...c.destacados };
  if (Array.isArray(c.banners) && c.banners.length) CONFIG.banners = c.banners;
  if (Array.isArray(c.marcas) && c.marcas.length) CONFIG.marcas = c.marcas;
  if (Array.isArray(c.marcas_grilla) && c.marcas_grilla.length) CONFIG.marcasGrilla = c.marcas_grilla;
  if (c.portada_tiles) CONFIG.tiles = c.portada_tiles;
  if (c.portada_enlaces) CONFIG.enlaces = c.portada_enlaces;
  if (c.talles_marca) CONFIG.tallesMarca = c.talles_marca;
  if (c.marcas_info) CONFIG.marcasInfo = c.marcas_info;
  if (Array.isArray(c.menu) && c.menu.length) CONFIG.menu = armarMenu(c.menu);
  if (Array.isArray(c.marcas_ocultas)) CONFIG.marcasOcultas = c.marcas_ocultas;
  if (c.contacto) {
    if (/^\d{8,15}$/.test(c.contacto.whatsapp || '')) LC.wa = c.contacto.whatsapp;
    if (c.contacto.telefono) LC.telefono = c.contacto.telefono;
  }
}
// Número de WhatsApp con formato legible (+595 983 715 488).
const fmtWa = n => { const d = String(n).replace(/\D/g, ''); return d.startsWith('595') && d.length === 12 ? `+595 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}` : '+' + d; };
// Si el contacto cambió en el panel, se corrigen los enlaces y textos que la página ya dibujó con el valor de respaldo.
function pintarContacto() {
  document.querySelectorAll('a[href*="wa.me/"]').forEach(a => { a.href = a.href.replace(/wa\.me\/\d+/, 'wa.me/' + LC.wa); });
  document.querySelectorAll('[data-wa-texto]').forEach(e => { e.textContent = (e.dataset.waTexto ? e.dataset.waTexto + ' ' : '') + fmtWa(LC.wa); });
  document.querySelectorAll('[data-tel]').forEach(e => { e.textContent = LC.telefono; e.href = 'tel:' + LC.telefono.replace(/[^\d+]/g, ''); });
}
// Las páginas esperan a `configLista` antes de dibujar filtros o pedir productos. Si tarda más de 3 s o falla, se sigue con el respaldo.
const configLista = (async () => {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch('/api/config', { signal: ctl.signal }); clearTimeout(t);
    if (r.ok) aplicarConfig(await r.json());
  } catch {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintarContacto); else pintarContacto();
})();

// Nombres exactos de la API (para mostrar en la ficha). El filtro público usa solo 4 grupos (GRUPO_LABEL, más abajo).
const GRUPO_NOMBRE = { FEMENINO: 'Femenino', MASCULINO: 'Masculino', UNISEX: 'Unisex', 'INFANTIL FEMENINO': 'Infantil femenino', 'INFANTIL MASCULINO': 'Infantil masculino', 'INFANTIL UNISEX': 'Infantil unisex', 'JUNIOR FEMENINO': 'Junior femenino', 'JUNIOR MASCULINO': 'Junior masculino', 'JUNIOR UNISEX': 'Junior unisex' };

async function rpc(fn, args = {}) {
  if (fn !== 'filters') await configLista; // los filtros no dependen de la config: se piden a la vez que ella
  // La API a veces responde 500 de forma pasajera: se reintenta hasta 3 veces.
  for (let i = 0; ; i++) {
    const r = await fetch(`/api/mayorista?fn=${fn}&a=${encodeURIComponent(JSON.stringify(args))}${CONFIG.ocultarPrecios && fn !== 'filters' ? '&sp=1' : ''}`);
    if (r.ok) return r.json();
    if (r.status < 500 || i >= 2) throw new Error(fn + ' HTTP ' + r.status);
    await new Promise(res => setTimeout(res, 400 * (i + 1)));
  }
}

// Se guarda la promesa (no el resultado): así varias llamadas a la vez comparten un solo pedido.
let _filtros = null;
const filtrosApi = () => _filtros || (_filtros = rpc('filters').catch(e => { _filtros = null; throw e; }));
if (/^\/(index|catalogo|producto|marcas)?(\.html)?$/.test(location.pathname)) filtrosApi().catch(() => {}); // adelanta el pedido en las páginas con productos

// Para filtrar por categoría hay que excluir los subgrupos de las demás (la API solo permite excluir).
async function excluirPara(cats, tipos = []) {
  const { subgrupos = [] } = await filtrosApi();
  const ocultos = LC.ocultar.map(subNorm);
  const subsDe = t => TIPOS[t] ? [...TIPOS[t].subgrupos, ...(TIPOS[t].cat ? subgrupos.filter(s => catDe(s) === TIPOS[t].cat) : [])] : [];
  const dePermitidos = tipos.length ? tipos.flatMap(subsDe).map(subNorm) : null;
  return subgrupos.filter(s => ocultos.includes(subNorm(s)) || (cats.length && !cats.includes(catDe(s))) || (dePermitidos && !dePermitidos.includes(subNorm(s))));
}

// La API filtra un solo grupo a la vez: con varios grupos tildados se piden por separado, se mezclan y se pagina acá.
// Filtro público: 4 grupos. Unisex cuenta en Femenino y en Masculino; Infantil unisex y Junior cuentan como Infantil.
const GRUPO_LABEL = { FEMENINO: 'Femenino', MASCULINO: 'Masculino', 'INFANTIL FEMENINO': 'Infantil femenino', 'INFANTIL MASCULINO': 'Infantil masculino' };
const GRUPOS_API = {
  FEMENINO: ['FEMENINO', 'UNISEX'], MASCULINO: ['MASCULINO', 'UNISEX'],
  'INFANTIL FEMENINO': ['INFANTIL FEMENINO', 'INFANTIL UNISEX', 'JUNIOR FEMENINO', 'JUNIOR UNISEX'],
  'INFANTIL MASCULINO': ['INFANTIL MASCULINO', 'INFANTIL UNISEX', 'JUNIOR MASCULINO', 'JUNIOR UNISEX'],
};
// Valores viejos o abreviados (enlaces guardados, menú) que se traducen a los 4 grupos.
const GRUPOS_ALIAS = {
  INFANTIL: ['INFANTIL FEMENINO', 'INFANTIL MASCULINO'], 'INFANTIL UNISEX': ['INFANTIL FEMENINO', 'INFANTIL MASCULINO'], 'JUNIOR UNISEX': ['INFANTIL FEMENINO', 'INFANTIL MASCULINO'],
  UNISEX: ['FEMENINO', 'MASCULINO'], 'JUNIOR FEMENINO': ['INFANTIL FEMENINO'], 'JUNIOR MASCULINO': ['INFANTIL MASCULINO'],
};
const gruposDe = txt => [...new Set(String(txt || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean).flatMap(g => GRUPOS_ALIAS[g] || (GRUPO_LABEL[g] ? [g] : [])))];
// Catálogo "Ver más": se pide a la API de a un tramo por vez (paginado) y se arman tarjetas por color con foto.
// Con varios grupos tildados se pide un tramo de cada uno y se intercalan.
// Un tipo reúne productos por subgrupo y por marca (la API no permite "marca O subgrupo" en una sola consulta):
// se hace una consulta por los subgrupos de los tipos y otra por cada marca de los tipos, y se unen sin repetir.
function consultasDe(tipos, marca) {
  if (!tipos.length) return [{}];
  const conSubs = tipos.some(t => TIPOS[t] && ((TIPOS[t].subgrupos || []).length || TIPOS[t].cat));
  const marcas = [...new Set(tipos.flatMap(t => (TIPOS[t] && TIPOS[t].marcas) || []))].filter(m => !marcaOculta(m) && (!marca || marca.trim().toUpperCase() === m));
  return [...(conSubs ? [{}] : []), ...marcas.map(m => ({ marca: m, sinTipos: true }))];
}
function crearCursor({ search, marca, grupos = [], cats = [], tipos = [], orden }) {
  const gruposApi = [...new Set(grupos.flatMap(g => GRUPOS_API[g] || [g]))]; // el filtro de 4 grupos se traduce a los grupos de la API
  const gs = consultasDe(tipos, marca).flatMap(q => (gruposApi.length ? gruposApi : ['']).map(g => ({ g, q, page: 0, tp: null, total: 0, fin: false })));
  const vistos = new Set();
  const cursor = {
    fin: !gs.length, total: 0, // total = productos que devuelve la API para el filtro (suma de las consultas; puede repetir alguno)
    // Devuelve al menos `minimo` tarjetas nuevas (o todas las que queden). Cada vuelta es una llamada paginada por grupo.
    async siguiente(minimo = 24, porLlamada = 36) {
      const nuevas = [];
      while (nuevas.length < minimo && !cursor.fin) {
        const activos = gs.filter(x => !x.fin), per = Math.max(2, Math.ceil(porLlamada / gs.length));
        const rs = await Promise.all(activos.map(x => paginaApi({ page: x.page + 1, size: per, search, marca: x.q.marca || marca, grupo: x.g, cats, tipos: x.q.sinTipos ? [] : tipos, orden })));
        const listas = rs.map((r, i) => {
          const x = activos[i]; x.page++; x.tp = r.total_pages; x.total = r.total; x.fin = x.page >= x.tp;
          return r.items.filter(p => !vistos.has(p.id) && vistos.add(p.id)).map(liviano);
        });
        cursor.total = gs.reduce((t, x) => t + x.total, 0); cursor.fin = gs.every(x => x.fin);
        const mezcla = [];
        for (let i = 0; listas.some(l => i < l.length); i++) listas.forEach(l => { if (i < l.length) mezcla.push(l[i]); });
        // Con varios grupos y orden por precio, se reordena el tramo mezclado (precio 0 siempre al final).
        if (/^precio_/.test(orden || '') && gs.length > 1) { const d = orden === 'precio_asc' ? 1 : -1, k = p => p.precio.normal || (d > 0 ? Infinity : -Infinity); mezcla.sort((a, b) => (k(a) - k(b)) * d || 0); mezcla.sort((a, b) => !a.precio.normal - !b.precio.normal); }
        nuevas.push(...porColor(mezcla));
      }
      return nuevas;
    },
  };
  return cursor;
}
const liviano = p => ({ ...p, colores: (p.colores || []).map(c => ({ nombre: c.nombre, stock: c.stock, img: c.img })) });
async function pagina(o = {}) {
  const q = { page: 1, size: 24, cats: [], ...o };
  return paginaApi({ ...q, grupo: q.grupo || '' });
}
async function paginaApi({ page = 1, size = 24, search, marca, grupo, cats = [], tipos = [], orden } = {}) {
  const a = { p_page: page, p_size: size };
  if (search) a.p_search = search;
  if (marca) a.p_marca = marca;
  if (grupo) a.p_grupo = grupo;
  // «Nuevos ingresos» = lo comprado más recientemente.
  if (orden) a.p_orden = orden === 'nuevos' ? 'compra' : orden;
  // La base descarta las temporadas apagadas en el panel («atemporada» se muestra siempre).
  const temporadas = CONFIG.temporadasOcultas.filter(t => t !== 'ATEMPORADA');
  if (temporadas.length) a.p_excluir_temporadas = temporadas;
  const ex = await excluirPara(cats, tipos);
  if (ex.length) a.p_excluir_subgrupos = ex;
  const r = await rpc('page', a);
  return { ...r, items: r.items.map(mapProducto) };
}

// ---- Buscador tolerante a errores ----
// La API exige que cada palabra figure tal cual en el producto. Acá se arman formas alternativas de lo escrito,
// de la más fiel a la más libre; quien busca las prueba en orden hasta que una traiga resultados.
const RELLENO = new Set(['en', 'de', 'del', 'para', 'con', 'el', 'la', 'los', 'las', 'un', 'una', 'y', 'talle', 'numero', 'nro']);
// Sin tildes (la ñ se conserva), en minúsculas y con un solo espacio.
const limpiarBusqueda = s => String(s || '').toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ').replace(/\s+/g, ' ').trim();
// La búsqueda es por fragmento, así que sacar la «s» final nunca pierde resultados («zapatillas» → «zapatilla»).
const sinS = w => (w.length >= 5 && w.endsWith('s') ? w.slice(0, -1) : w);
const claveBusqueda = s => limpiarBusqueda(s).split(' ').map(sinS).join(' ');
function conSinonimos(texto) {
  let t = ` ${claveBusqueda(texto)} `;
  [...CONFIG.sinonimos].sort((a, b) => b.de.length - a.de.length).forEach(x => { t = t.split(` ${claveBusqueda(x.de)} `).join(` ${claveBusqueda(x.a)} `); });
  return t.trim();
}
// Distancia entre dos palabras (letras agregadas, quitadas, cambiadas o invertidas).
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// Palabra de marca o subgrupo más parecida a la escrita; si ninguna está cerca, queda igual.
function corregir(palabra, vocabulario) {
  if (palabra.length < 4 || /\d/.test(palabra) || vocabulario.includes(palabra)) return palabra;
  const tope = palabra.length >= 7 ? 2 : 1;
  let mejor = palabra, menor = tope + 1;
  for (const v of vocabulario) if (Math.abs(v.length - palabra.length) <= tope) { const n = distancia(palabra, v); if (n < menor) { menor = n; mejor = v; } }
  return mejor;
}
// Devuelve [{ texto, tipo }]: 'igual' (lo mismo, sin avisar), 'corregido' o 'parcial' (solo una de las palabras).
async function alternativasBusqueda(q) {
  const { marcas = [], subgrupos = [] } = await filtrosApi().catch(() => ({}));
  const vocabulario = [...new Set([...marcas, ...subgrupos].flatMap(x => claveBusqueda(x).split(/[^a-zñ]+/)).filter(w => w.length >= 4))];
  const deMarca = marcas.flatMap(x => claveBusqueda(x).split(' '));
  const peso = w => (deMarca.includes(w) ? 2 : vocabulario.includes(w) ? 1 : 0);
  const lista = [], agregar = (texto, tipo) => { if (texto && !lista.some(x => x.texto === texto)) lista.push({ texto, tipo }); };
  const base = conSinonimos(q);
  agregar(base, base === claveBusqueda(q) ? 'igual' : 'corregido');
  // Palabra repetida pegada («lupolupo»), relleno y «talle 19» / «en 19» (el buscador no filtra por talle).
  const limpio = conSinonimos(base.replace(/\b(?:en|talle|numero|nro) \d{1,2}\b/g, ' ').split(' ').filter(w => w && !RELLENO.has(w)).map(w => w.replace(/^([a-zñ]{3,})\1$/, '$1')).join(' '));
  agregar(limpio, 'corregido');
  const palabras = limpio.split(' ').filter(Boolean);
  agregar(conSinonimos(palabras.map(w => (w.length >= 6 && /es$/.test(limpiarBusqueda(q)) && w.endsWith('e') ? w.slice(0, -1) : w)).join(' ')), 'corregido');
  const letras = palabras.map(w => (vocabulario.includes(w) ? w : w.replace(/z/g, 's')));
  agregar(conSinonimos(letras.join(' ')), 'corregido');
  agregar(conSinonimos(letras.map(w => corregir(w, vocabulario)).join(' ')), 'corregido');
  agregar(conSinonimos(letras.map(w => (vocabulario.includes(w) ? w : w.replace(/v/g, 'b'))).join(' ')), 'corregido');
  agregar(conSinonimos(letras.map(w => (vocabulario.includes(w) ? w : w.replace(/b/g, 'v'))).join(' ')), 'corregido');
  agregar(letras.filter(w => !/^\d{1,2}$/.test(w)).join(' '), 'corregido');
  // Nada con todas las palabras: se prueba con una sola, primero las que son marca o subgrupo.
  if (palabras.length > 1) letras.map(w => corregir(w, vocabulario)).filter(w => w.length >= 3 && !/^\d+$/.test(w))
    .sort((a, b) => peso(b) - peso(a) || b.length - a.length)
    .forEach(w => agregar(conSinonimos(w), 'parcial'));
  return lista;
}

async function productoPorCodigo(cod) {
  const a = { p_size: 10, p_search: cod };
  const r = await rpc('page', a);
  const it = r.items.find(i => i.codFabrica === cod);
  return it ? mapProducto(it) : null;
}

// ---- Precios (guaraníes, sin decimales) ----
// Solo se muestra el precio normal: las promociones se negocian aparte (el API igual las trae; ver precioMayoristaPromo).
function precioDe(p) {
  if (CONFIG.ocultarPrecios || p.precioMayorista === undefined) return { normal: 0, actual: 0, promo: false, oculto: true };
  const normal = Number(p.precioMayorista) || 0;
  return { normal, actual: normal, promo: false };
}
const gs = n => 'Gs. ' + Math.round(n).toLocaleString('es-PY');

// ---- Mapeo al modelo del sitio ----
const imgUrl = (c, w) => c && c.imgId ? `https://lh3.googleusercontent.com/d/${c.imgId}=w${w}${c.imgV ? '?v=' + c.imgV : ''}` : null;
// Numeración de los talles numéricos de una marca: 'EU' (europea), 'BR' (brasileña) o null si no está definida en el panel
// o no aplica a esa categoría (cada marca indica en qué categorías vale su numeración).
const sistemaTalle = (marca, categoria) => { const m = CONFIG.tallesMarca[(marca || '').trim().toUpperCase()]; return m && (!categoria || m.cats.includes(categoria)) ? m.sistema : null; };
// Logo y nombre para mostrar de una marca (panel > Marcas). Sin datos: el nombre tal cual viene del sistema.
// Marcas que se ocultan por completo (panel > Marcas): no se muestran sus productos ni se listan en filtros o portada.
const marcaOculta = marca => CONFIG.marcasOcultas.includes((marca || '').trim().toUpperCase());
const infoMarca = marca => CONFIG.marcasInfo[(marca || '').trim().toUpperCase()] || {};
// Tarjeta de marca (logo, o el nombre en texto si no tiene logo). La usan la portada, /empresa y /marcas.
const nombreMarca = m => infoMarca(m).nombre || m;
const tarjetaMarca = m => {
  const i = infoMarca(m), n = esc(nombreMarca(m)), href = `catalogo.html?marca=${encodeURIComponent(m)}`;
  return i.logo
    ? `<a href="${href}" class="card-lift bg-white border border-line rounded-2xl h-24 px-4 flex items-center justify-center" aria-label="${n}"><img src="${esc(i.logo)}" alt="${n}" loading="lazy" class="max-h-14 max-w-full w-auto object-contain"></a>`
    : `<a href="${href}" class="card-lift bg-white border border-line rounded-2xl h-24 px-3 flex items-center justify-center text-center font-black uppercase tracking-wide text-sm text-ink hover:text-brand">${n}</a>`;
};
const TALLE_ALIAS = { PQ: 'P', MD: 'M', GD: 'G', DVS: 'Único', TU: 'Único' };
const TALLE_ORDEN = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XXG', 'Único'];
const talleLabel = t => TALLE_ALIAS[String(t).toUpperCase()] || String(t);
const talleKey = t => { const l = talleLabel(t), n = parseFloat(l); if (!isNaN(n)) return [0, n]; const i = TALLE_ORDEN.indexOf(l); return [1, i < 0 ? 99 : i]; };
const cmpTalle = (a, b) => { const x = talleKey(a.talle), y = talleKey(b.talle); return x[0] - y[0] || x[1] - y[1]; };

// Algunos productos vienen del sistema con el nombre repetido y cortado («X / X / X / X cort»). Se muestra una sola vez;
// si las partes son distintas, el nombre queda como está.
function limpiarNombre(nombre) {
  const original = String(nombre || '').trim(), partes = original.split(/\s+\/\s+/);
  if (partes.length < 2) return original;
  const unicas = partes.filter((x, i) => partes.findIndex(y => y.toUpperCase() === x.toUpperCase()) === i);
  const ultima = partes[partes.length - 1].toUpperCase();
  // El campo tiene un largo máximo: la última repetición suele llegar incompleta.
  const cortada = (unicas.length < partes.length || original.length >= 55) && unicas.length > 1 && unicas.slice(0, -1).some(x => x.toUpperCase().startsWith(ultima));
  if (cortada) unicas.pop();
  return unicas.length < partes.length ? unicas.join(' / ') : original;
}
function mapProducto(p) {
  const colores = (p.colores || []).map(c => ({
    nombre: c.color, stock: c.totalStock, img: imgUrl(c, 400), imgGrande: imgUrl(c, 1000),
    talles: (c.talles || []).slice().sort(cmpTalle).map(t => ({ talle: talleLabel(t.talle), stock: t.totalStock })),
  }));
  const conFoto = colores.find(c => c.img);
  return {
    id: p.codFabrica, ref: p.codFabrica, nombre: limpiarNombre(p.nmProduto), marca: p.marca, categoria: catDe(p.subgrupo), subgrupo: (p.subgrupo || '').trim(),
    genero: GRUPO_NOMBRE[p.grupo] || p.grupo, stock: p.totalStock, precio: precioDe(p), temporada: p.colecao, compra: p.fechaCompra, colores, imagen: conFoto ? conFoto.img : null,
  };
}

// Una tarjeta por color: cada producto se repite una vez por cada color con stock. Los colores sin foto no se muestran.
// Stock mínimo (total del color) para mostrarlo: calzados más de 5 pares, el resto 4 o más.
const stockMinimo = p => CONFIG.stockMinimo[p.categoria] ?? CONFIG.stockMinimo['*'] ?? 4;
const colorVisible = (p, c) => c.stock >= stockMinimo(p);
// Panel > Reglas > Temporadas.
const temporadaOculta = p => { const t = String(p.temporada || '').trim().toUpperCase(); return t !== 'ATEMPORADA' && CONFIG.temporadasOcultas.includes(t); };
// Panel > Reglas > Antigüedad: solo lo comprado desde cierta fecha.
const compraVieja = p => !!CONFIG.compraDesde && (p.compra ? p.compra < CONFIG.compraDesde : !CONFIG.compraSinFecha);
const productoOculto = p => marcaOculta(p.marca) || temporadaOculta(p) || compraVieja(p);
function porColor(items) {
  return items.filter(p => !productoOculto(p)).flatMap(p => (p.colores || []).filter(c => colorVisible(p, c) && (c.img || !CONFIG.ocultarSinFoto)).map(c => ({ ...p, colorSel: c, imagen: c.img })));
}

// ---- Presentación ----
const SIN_FOTO = '<div class="w-full h-full flex items-center justify-center bg-soft text-slate-300"><span class="material-symbols-outlined text-[48px]">image_not_supported</span></div>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const waUrl = txt => `https://wa.me/${LC.wa}` + (txt ? '?text=' + encodeURIComponent(txt) : '');

function cardApi(p) {
  const cs = p.colorSel, href = 'producto.html?cod=' + encodeURIComponent(p.id) + (cs ? '&color=' + encodeURIComponent(cs.nombre) : '');
  return `<article class="card-lift group bg-white border border-line rounded-card overflow-hidden flex flex-col">
    <div class="relative bg-white aspect-square overflow-hidden">
      <a href="${href}" class="block w-full h-full" aria-label="Ver ${esc(p.nombre)}">
        ${p.imagen ? `<img src="${p.imagen}" alt="${esc(p.nombre)}" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300">` : SIN_FOTO}
      </a>
      ${botonCarrito(p, 'absolute bottom-2 right-2 w-10 h-10 rounded-full')}
    </div>
    <div class="p-4 pt-3 flex flex-col gap-1 flex-1 border-t border-line">
      <p class="text-[11px] font-bold uppercase tracking-wider text-brand">${esc(p.marca)}</p>
      <h3 class="font-bold text-sm leading-snug uppercase"><a href="${href}" class="hover:text-brand">${esc(p.nombre)}</a></h3>
      <div class="mt-auto pt-2">${precioHtml(p.precio)}</div>
      <p class="text-xs text-muted">REF: ${esc(p.ref)} · ${esc(p.genero)}</p>
      ${cs && cs.nombre !== 'DVS' ? `<p class="text-xs font-bold text-ink uppercase">Color: ${esc(cs.nombre)}</p>` : ''}
    </div>
  </article>`;
}

function precioHtml(pr, grande) {
  if (pr && pr.oculto) return grande ? `<p class="text-sm font-bold text-ink">Consultá con un asesor</p>` : '';
  if (!pr || !pr.actual) return `<p class="text-sm font-bold text-muted">Precio: consultar</p>`;
  const t = grande ? 'text-2xl' : 'text-base';
  return pr.promo
    ? `<p class="${t} font-black text-brand leading-tight">${gs(pr.actual)} <span class="text-xs font-semibold text-muted line-through">${gs(pr.normal)}</span></p>`
    : `<p class="${t} font-black text-ink leading-tight">${gs(pr.actual)}</p>`;
}

// ---- Skeleton (marcadores animados mientras cargan los productos) ----
const skeletonCard = () => `<div class="sk-card bg-white border border-line rounded-card overflow-hidden flex flex-col" aria-hidden="true">
  <div class="sk aspect-square rounded-none"></div>
  <div class="p-4 pt-3 flex flex-col gap-2 border-t border-line">
    <div class="sk h-3 w-1/3"></div><div class="sk h-4 w-5/6"></div><div class="sk h-5 w-1/2 mt-2"></div><div class="sk h-3 w-2/3"></div>
  </div></div>`;
const skeletons = n => Array.from({ length: n }, skeletonCard).join('');
const skeletonFicha = () => `<div class="grid lg:grid-cols-2 gap-8 mt-5" aria-hidden="true">
  <div class="sk aspect-square rounded-card"></div>
  <div class="flex flex-col gap-4"><div class="sk h-3 w-24"></div><div class="sk h-10 w-3/4"></div><div class="sk h-3 w-32"></div>
    <div class="sk h-20 w-full rounded-2xl"></div><div class="sk h-4 w-20 mt-2"></div>
    <div class="flex gap-2"><div class="sk h-16 w-16"></div><div class="sk h-16 w-16"></div><div class="sk h-16 w-16"></div></div>
    <div class="sk h-4 w-40 mt-2"></div><div class="grid grid-cols-4 gap-2"><div class="sk h-16"></div><div class="sk h-16"></div><div class="sk h-16"></div><div class="sk h-16"></div></div>
    <div class="sk h-12 w-full rounded-full mt-2"></div></div></div>`;

// ---- Carrito (guarda producto + color elegido; vive en el navegador del cliente) ----
const CARRITO_KEY = 'lc_carrito';
const claveCarrito = (id, color) => id + '|' + (color || '');
const carrito = {
  leer() { try { return JSON.parse(localStorage.getItem(CARRITO_KEY)) || []; } catch { return []; } },
  guardar(l) { localStorage.setItem(CARRITO_KEY, JSON.stringify(l)); window.dispatchEvent(new Event('carrito')); },
  tiene(k) { return this.leer().some(x => claveCarrito(x.id, x.color) === k); },
  agregar(it) { const l = this.leer(), k = claveCarrito(it.id, it.color); if (!l.some(x => claveCarrito(x.id, x.color) === k)) { l.push(it); this.guardar(l); return true; } return false; },
  quitar(k) { this.guardar(this.leer().filter(x => claveCarrito(x.id, x.color) !== k)); },
  vaciar() { this.guardar([]); },
};
// Atributos del botón "agregar" para un producto y el color elegido (img = foto de ese color).
function attrsCarrito(p, color, img) {
  return `data-cart="${esc(claveCarrito(p.id, color))}" data-id="${esc(p.id)}" data-nombre="${esc(p.nombre)}" data-marca="${esc(p.marca)}" data-color="${esc(color || '')}" data-img="${esc(img || '')}"`;
}
function botonCarrito(p, clases) {
  const c = p.colorSel || (p.colores || []).find(x => x.img) || (p.colores || [])[0];
  const color = c ? c.nombre : '', en = carrito.tiene(claveCarrito(p.id, color));
  return `<button type="button" ${attrsCarrito(p, color, c && c.img)} aria-label="Agregar a la cotización" title="${en ? 'En la cotización' : 'Agregar a la cotización'}" class="${clases} flex items-center justify-center shadow-md transition-colors ${en ? 'bg-brand text-white' : 'bg-white text-brand hover:bg-brand hover:text-white'}"><span class="material-symbols-outlined text-[20px]">${en ? 'check' : 'add'}</span></button>`;
}
function avisoCarrito(txt) {
  let t = document.getElementById('aviso-carrito');
  if (!t) { t = document.createElement('div'); t.id = 'aviso-carrito'; t.setAttribute('role', 'status'); t.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] bg-ink text-white text-sm font-bold rounded-md px-4 py-3 shadow-lg transition-opacity'; document.body.appendChild(t); }
  t.innerHTML = txt + ' · <a href="carrito.html" class="underline">Ver cotización</a>'; t.style.opacity = 1;
  clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = 0; }, 2800);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cart]'); if (!b) return;
  e.preventDefault();
  const d = b.dataset;
  const nuevo = carrito.agregar({ id: d.id, nombre: d.nombre, marca: d.marca, color: d.color, img: d.img });
  document.querySelectorAll('[data-cart]').forEach(x => { if (x.dataset.cart === d.cart) { x.classList.remove('bg-white', 'text-brand', 'hover:bg-brand', 'hover:text-white'); x.classList.add('bg-brand', 'text-white'); const i = x.querySelector('.material-symbols-outlined'); if (i) i.textContent = 'check'; } });
  if (nuevo && window.lcTrack) lcTrack('cotizar', { producto: d.id, nombre: d.nombre, marca: d.marca, color: d.color });
  avisoCarrito(nuevo ? 'Agregado a la cotización' : 'Ya está en la cotización');
});

// Pone cada botón [data-cart] de la página según lo que hay en el carrito (agregado / no agregado).
// Se llama al volver con «atrás» (la página restaurada de memoria conserva el dibujo viejo), al volver a la pestaña y cuando otra pestaña cambia el carrito.
function sincronizarCarrito() {
  const claves = new Set(carrito.leer().map(x => claveCarrito(x.id, x.color)));
  document.querySelectorAll('[data-cart]').forEach(x => {
    const en = claves.has(x.dataset.cart), i = x.querySelector('.material-symbols-outlined');
    x.classList.toggle('bg-brand', en); x.classList.toggle('text-white', en);
    x.classList.toggle('bg-white', !en && x.id !== 'agregar'); x.classList.toggle('text-brand', !en);
    x.classList.toggle('hover:bg-brand', !en); x.classList.toggle('hover:text-white', !en);
    if (i) i.textContent = en ? 'check' : 'add';
    if (x.id === 'agregar') x.lastChild.textContent = en ? 'En la cotización' : 'Agregar a la cotización';
    else x.title = en ? 'En la cotización' : 'Agregar a la cotización';
  });
}
window.addEventListener('pageshow', e => { if (e.persisted) sincronizarCarrito(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizarCarrito(); });
window.addEventListener('storage', e => { if (e.key === CARRITO_KEY) sincronizarCarrito(); });
