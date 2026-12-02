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

const CATEGORIAS = { calzado: 'Calzados', ropa: 'Ropa', deporte: 'Deportes y accesorios', bolso: 'Bolsos, carteras y billeteras', accesorio: 'Accesorios', otros: 'Otros' };
// Subgrupo del sistema -> categoría del sitio (por patrón; lo no reconocido cae en "otros").
const CAT_REGLAS = [
  ['calzado', /^(BOTA|SANDALIA|CHAMPION|ZAPATILLA|ZAPATO|CHATITA|FUTBOL (SALON|CAMPO|SUIZO)$|TENIS$|DEPORTIVO|ALPARGATA|CHINELA|PANTUFLA|MOCASIN|BORCEGO|PALMILLA|SUECO)/],
  ['bolso', /^(BOLSO|CARTERA|BILLETERA|MOCHILA|MORRAL|RI[ÑN]ONERA|CARTUCHERA|LUNCHERA|FUNDA)/],
  ['ropa', /^(CAMISETA|CAMISA|BLUSA|POLO|BUZO|CAMPERA|MOLETON|PULOVER|SUETER|CONJUNTO|SHORT|BERMUDA|PANTALON|JEANS|LEGGINS|POLLERA|ENTERIZO|PIJAMA|BOXERS|ROPA INTERIOR|BRASIER|TRAJE|MEDIA|NATACION$|VESTIDO)/],
  ['deporte', /^(PELOTA|RED |ARO |GUANTE|BOXEO|MUSCULACION|GYM|ACCESORIOS GYM|PILATE|PROTECTOR|FUTBOL ACCESORIOS|TENIS DE MESA|NATACION ACCESORIO|FISIOTERAPIA|TROFEO|MEDALLA)/],
  ['accesorio', /^(KEPIS|LENTES|CINTO|LLAVERO|PULSERA|BOTELLA|TERMO|ACCESORIO)/],
];
const subNorm = s => (s || '').trim().toUpperCase();
const catDe = sub => { const s = subNorm(sub); const r = CAT_REGLAS.find(([, re]) => re.test(s)); return r ? r[0] : 'otros'; };
const GRUPO_LABEL = { FEMENINO: 'Femenino', MASCULINO: 'Masculino', 'JUNIOR FEMENINO': 'Junior femenino', 'JUNIOR MASCULINO': 'Junior masculino', 'JUNIOR UNISEX': 'Junior unisex', 'INFANTIL FEMENINO': 'Infantil femenino', 'INFANTIL MASCULINO': 'Infantil masculino', 'INFANTIL UNISEX': 'Infantil unisex', UNISEX: 'Unisex', VARIOS: 'Varios' };

async function rpc(fn, args = {}) {
  const r = await fetch(`/api/mayorista?fn=${fn}&a=${encodeURIComponent(JSON.stringify(args))}`);
  if (!r.ok) throw new Error(fn + ' HTTP ' + r.status);
  return r.json();
}

let _filtros = null;
async function filtrosApi() { return _filtros || (_filtros = await rpc('filters')); }

// Para filtrar por categoría hay que excluir los subgrupos de las demás (la API solo permite excluir).
async function excluirPara(cats) {
  const { subgrupos = [] } = await filtrosApi();
  const ocultos = LC.ocultar.map(subNorm);
  return subgrupos.filter(s => ocultos.includes(subNorm(s)) || (cats.length && !cats.includes(catDe(s))));
}

async function pagina({ page = 1, size = 24, search, marca, grupo, cats = [] } = {}) {
  const a = { p_page: page, p_size: size };
  if (search) a.p_search = search;
  if (marca) a.p_marca = marca;
  if (grupo) a.p_grupo = grupo;
  const ex = await excluirPara(cats);
  if (ex.length) a.p_excluir_subgrupos = ex;
  const r = await rpc('page', a);
  return { ...r, items: r.items.map(mapProducto) };
}

async function productoPorCodigo(cod) {
  const a = { p_size: 10, p_search: cod };
  const r = await rpc('page', a);
  const it = r.items.find(i => i.codFabrica === cod);
  return it ? mapProducto(it) : null;
}

// ---- Precios (guaraníes, sin decimales) ----
const fechaOk = f => { if (!f || String(f).startsWith('1899')) return null; const d = new Date(f); return isNaN(d) ? null : d; };
function precioDe(p) {
  const normal = Number(p.precioMayorista) || 0, promo = Number(p.precioMayoristaPromo) || 0;
  const hoy = new Date(), ini = fechaOk(p.precioMayoristaPromoInicio), fin = fechaOk(p.precioMayoristaPromoValidade);
  if (fin) fin.setHours(23, 59, 59, 999);
  const vigente = promo > 0 && (!normal || promo < normal) && (!ini || ini <= hoy) && (!fin || fin >= hoy);
  return { normal, actual: vigente ? promo : normal, promo: vigente };
}
const gs = n => 'Gs. ' + Math.round(n).toLocaleString('es-PY');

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
    genero: GRUPO_LABEL[p.grupo] || p.grupo, stock: p.totalStock, precio: precioDe(p), colores, imagen: conFoto ? conFoto.img : null,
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
      <div class="mt-auto pt-2">${precioHtml(p.precio)}</div>
      <p class="text-xs text-muted">REF: ${esc(p.ref)} · ${esc(p.genero)}</p>
    </div>
  </article>`;
}

function precioHtml(pr, grande) {
  if (!pr || !pr.actual) return `<p class="text-sm font-bold text-muted">Precio: consultar</p>`;
  const t = grande ? 'text-2xl' : 'text-base';
  return pr.promo
    ? `<p class="${t} font-black text-brand leading-tight">${gs(pr.actual)} <span class="text-xs font-semibold text-muted line-through">${gs(pr.normal)}</span></p>`
    : `<p class="${t} font-black text-ink leading-tight">${gs(pr.actual)}</p>`;
}
