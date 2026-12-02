// Configuración del sitio y cliente de la API de productos (Supabase, solo lectura, clave pública).
// La API NO trae precios mayoristas: el sitio muestra "consultar" y cotiza por WhatsApp.
const LC = {
  nombre: 'La Costa SRL',
  wa: '595983715488',
  telefono: '+595 61 504 285',
  email: 'mkt@lacostasrl.com.py',
  ciudad: 'Ciudad del Este, Paraguay',
  instagram: 'https://www.instagram.com/lacostasrl/',
  facebook: 'https://www.facebook.com/lacostasrlpy/',
  web: 'https://www.lacostasrl.com.py',
  // Sucursales del sistema cuyo stock se muestra. [] = todas. Ajustar cuando se defina cuál es el depósito de La Costa.
  sucursales: [],
  // Subgrupos internos que no se muestran al público.
  ocultar: ['MKT', 'MKT VARIOS', 'MUESTRA'],
};
const API_URL = 'https://hyjshnfeioabpqqlvmmt.supabase.co';
const API_KEY = 'sb_publishable_LBBovOYMtitU6CHfSkfAWg_aQR7GRet'; // pública (publishable), segura para el navegador

const CATEGORIAS = { calzado: 'Calzados', ropa: 'Ropa', deporte: 'Deportes y accesorios deportivos', bolso: 'Bolsos, carteras y billeteras', accesorio: 'Accesorios', otros: 'Otros' };
// Subgrupo del sistema -> categoría del sitio (por patrón; lo no reconocido cae en "otros").
const CAT_REGLAS = [
  ['calzado', /^(BOTA|SANDALIA|CHAMPION|ZAPATILLA|ZAPATO|CHATITA|FUTBOL (SALON|CAMPO|SUIZO)$|TENIS$|DEPORTIVO|ALPARGATA|CHINELA|PANTUFLA|MOCASIN|BORCEGO|PALMILLA)/],
  ['bolso', /^(BOLSO|CARTERA|BILLETERA|MOCHILA|MORRAL|RI[ÑN]ONERA|CARTUCHERA|LUNCHERA|FUNDA)/],
  ['ropa', /^(CAMISETA|CAMISA|BLUSA|POLO|BUZO|CAMPERA|MOLETON|PULOVER|SUETER|CONJUNTO|SHORT|BERMUDA|PANTALON|JEANS|LEGGINS|POLLERA|ENTERIZO|PIJAMA|BOXERS|ROPA INTERIOR|BRASIER|TRAJE|MEDIA|NATACION$)/],
  ['deporte', /^(PELOTA|RED |ARO |GUANTE|BOXEO|MUSCULACION|GYM|ACCESORIOS GYM|PILATE|PROTECTOR|FUTBOL ACCESORIOS|TENIS DE MESA|NATACION ACCESORIO|FISIOTERAPIA|TROFEO|MEDALLA)/],
  ['accesorio', /^(KEPIS|LENTES|CINTO|LLAVERO|PULSERA|BOTELLA|TERMO|ACCESORIO)/],
];
const subNorm = s => (s || '').trim().toUpperCase();
const catDe = sub => { const s = subNorm(sub); const r = CAT_REGLAS.find(([, re]) => re.test(s)); return r ? r[0] : 'otros'; };
const GRUPO_LABEL = { FEMENINO: 'Femenino', MASCULINO: 'Masculino', 'JUNIOR FEMENINO': 'Junior femenino', 'JUNIOR MASCULINO': 'Junior masculino', 'JUNIOR UNISEX': 'Junior unisex', 'INFANTIL FEMENINO': 'Infantil femenino', 'INFANTIL MASCULINO': 'Infantil masculino', 'INFANTIL UNISEX': 'Infantil unisex', UNISEX: 'Unisex', VARIOS: 'Varios' };

async function rpc(fn, args = {}) {
  const r = await fetch(`${API_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: API_KEY, Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(fn + ' HTTP ' + r.status);
  return r.json();
}

let _filtros = null;
async function filtrosApi() { return _filtros || (_filtros = await rpc('get_products_filters')); }

// Para filtrar por categoría hay que excluir los subgrupos de las demás (la API solo permite excluir).
async function excluirPara(cats) {
  const { subgrupos = [] } = await filtrosApi();
  const ocultos = LC.ocultar.map(subNorm);
  return subgrupos.filter(s => ocultos.includes(subNorm(s)) || (cats.length && !cats.includes(catDe(s))));
}

async function pagina({ page = 1, size = 24, search, marca, grupo, cats = [] } = {}) {
  const a = { p_page: page, p_size: size };
  if (LC.sucursales.length) a.p_sucursales = LC.sucursales;
  if (search) a.p_search = search;
  if (marca) a.p_marca = marca;
  if (grupo) a.p_grupo = grupo;
  const ex = await excluirPara(cats);
  if (ex.length) a.p_excluir_subgrupos = ex;
  const r = await rpc('get_products_page', a);
  return { ...r, items: r.items.map(mapProducto) };
}

async function productoPorCodigo(cod) {
  const a = { p_size: 10, p_search: cod };
  if (LC.sucursales.length) a.p_sucursales = LC.sucursales;
  const r = await rpc('get_products_page', a);
  const it = r.items.find(i => i.codFabrica === cod);
  return it ? mapProducto(it) : null;
}

// ---- Mapeo al modelo del sitio ----
const imgUrl = (c, w) => c && c.imgId ? `https://lh3.googleusercontent.com/d/${c.imgId}=w${w}${c.imgV ? '?v=' + c.imgV : ''}` : null;
const TALLE_ALIAS = { PQ: 'P', MD: 'M', GD: 'G', DVS: 'Único', TU: 'Único' };
const TALLE_ORDEN = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XXG', 'Único'];
const talleLabel = t => TALLE_ALIAS[String(t).toUpperCase()] || String(t);
const talleKey = t => { const l = talleLabel(t), n = parseFloat(l); if (!isNaN(n)) return [0, n]; const i = TALLE_ORDEN.indexOf(l); return [1, i < 0 ? 99 : i]; };
const cmpTalle = (a, b) => { const x = talleKey(a.talle), y = talleKey(b.talle); return x[0] - y[0] || x[1] - y[1]; };

function mapProducto(p) {
  const colores = (p.colores || []).map(c => ({
    nombre: c.color, stock: c.totalStock, img: imgUrl(c, 400), imgGrande: imgUrl(c, 1000),
    talles: (c.talles || []).slice().sort(cmpTalle).map(t => ({ talle: talleLabel(t.talle), stock: t.totalStock })),
  }));
  const conFoto = colores.find(c => c.img);
  return {
    id: p.codFabrica, ref: p.codFabrica, nombre: p.nmProduto, marca: p.marca, categoria: catDe(p.subgrupo), subgrupo: (p.subgrupo || '').trim(),
    genero: GRUPO_LABEL[p.grupo] || p.grupo, stock: p.totalStock, colores, imagen: conFoto ? conFoto.img : null,
  };
}

// ---- Presentación ----
const SIN_FOTO = '<div class="w-full h-full flex items-center justify-center bg-soft text-slate-300"><span class="material-symbols-outlined text-[48px]">image_not_supported</span></div>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const waUrl = txt => `https://wa.me/${LC.wa}` + (txt ? '?text=' + encodeURIComponent(txt) : '');

function cardApi(p) {
  const href = 'producto.html?cod=' + encodeURIComponent(p.id);
  return `<article class="card-lift group bg-white border border-line rounded-card overflow-hidden flex flex-col">
    <a href="${href}" class="relative block bg-white aspect-square overflow-hidden" aria-label="Ver ${esc(p.nombre)}">
      ${p.imagen ? `<img src="${p.imagen}" alt="${esc(p.nombre)}" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300">` : SIN_FOTO}
    </a>
    <div class="p-4 pt-3 flex flex-col gap-1 flex-1 border-t border-line">
      <p class="text-[11px] font-bold uppercase tracking-wider text-brand">${esc(p.marca)}</p>
      <h3 class="font-bold text-sm leading-snug uppercase"><a href="${href}" class="hover:text-brand">${esc(p.nombre)}</a></h3>
      <p class="text-xs text-muted mt-auto pt-2">REF: ${esc(p.ref)} · ${esc(p.genero)}</p>
    </div>
  </article>`;
}
