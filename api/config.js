// Configuración de la web (reglas de catálogo, tipos, banners…) guardada en Supabase (proyecto propio de la web).
// Solo lectura pública: las tablas tienen RLS con "select" para anon. Las escrituras las hace el panel /admin.
// Variables opcionales: CONFIG_SUPABASE_URL, CONFIG_SUPABASE_KEY (la clave publishable/anon; no es secreta).
const reglas = require('../assets/js/reglas-fecha.js');
const URL_BASE = process.env.CONFIG_SUPABASE_URL || 'https://gfpjwvnblglbgiszcwzn.supabase.co';
const KEY = process.env.CONFIG_SUPABASE_KEY || 'sb_publishable_0LIc_7obEVolt_6lvpVLiw_deAt05Vq';

const leer = async tabla => {
  const r = await fetch(`${URL_BASE}/rest/v1/${tabla}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(tabla + ' HTTP ' + r.status);
  return r.json();
};

module.exports = async function handler(req, res) {
  try {
    const [categorias, subgrupos, tipos, tipoSub, stockMin, config, banners, marcas, grilla, marcasInfo, menuItems, tipoMarcas] = await Promise.all(
      ['categorias', 'subgrupos', 'tipos', 'tipo_subgrupos', 'stock_minimo', 'config', 'banners', 'marcas_cinta', 'marcas_grilla', 'marcas', 'menu_items', 'tipo_marcas'].map(leer));
    const hoy = new Date().toISOString().slice(0, 10);
    const cfg = Object.fromEntries(config.map(c => [c.clave, c.valor]));
    const out = {
      categorias: categorias.sort((a, b) => a.orden - b.orden),
      subgrupos: subgrupos.map(s => ({ nombre: s.nombre, categoria: s.categoria, oculto: s.oculto })),
      tipos: tipos.filter(t => t.activo).sort((a, b) => a.orden - b.orden)
        .map(t => ({ clave: t.clave, etiqueta: t.etiqueta, en_filtro: t.en_filtro !== false, marcas: tipoMarcas.filter(x => x.tipo === t.clave).map(x => x.marca), subgrupos: tipoSub.filter(x => x.tipo === t.clave).map(x => x.subgrupo) })),
      stock_minimo: Object.fromEntries(stockMin.map(s => [s.clave, s.minimo])),
      ocultar_sin_foto: cfg.ocultar_sin_foto !== false,
      ocultar_precios: cfg.ocultar_precios === true,
      temporadas_ocultas: reglas.temporadasOcultas(cfg),
      compra_desde: reglas.compraDesde(cfg),
      compra_sin_fecha: !!(cfg.compra && cfg.compra.sin_fecha),
      sinonimos: Array.isArray(cfg.sinonimos) ? cfg.sinonimos : [],
      nuevos: cfg.nuevos || null,
      destacados: cfg.destacados || null,
      portada_tiles: cfg.portada_tiles || {},
      portada_enlaces: cfg.portada_enlaces || {},
      banners: banners.filter(b => b.activo && (!b.desde || b.desde <= hoy) && (!b.hasta || b.hasta >= hoy)).sort((a, b) => a.orden - b.orden)
        .map(b => ({ imagen: b.imagen, imagen_movil: b.imagen_movil || null, alt: b.alt, href: b.href })),
      talles_marca: Object.fromEntries(marcasInfo.filter(m => m.sistema).map(m => [m.marca.trim().toUpperCase(), { sistema: m.sistema, cats: m.categorias_talle || [] }])),
      menu: menuItems.filter(m => m.activo).sort((a, b) => a.orden - b.orden || a.id - b.id)
        .map(m => ({ id: m.id, padre_id: m.padre_id, etiqueta: m.etiqueta, enlace: m.enlace, cats: m.cats, tipos: m.tipos, grupos: m.grupos, marca: m.marca, ord: m.ord })),
      marcas_ocultas: marcasInfo.filter(m => m.oculta).map(m => m.marca.trim().toUpperCase()),
      marcas_info: Object.fromEntries(marcasInfo.filter(m => m.logo || m.nombre_visible).map(m => [m.marca.trim().toUpperCase(), { logo: m.logo || null, nombre: m.nombre_visible || null }])),
      contacto: { whatsapp: cfg.whatsapp && cfg.whatsapp.numero || null, telefono: cfg.telefono && cfg.telefono.texto || null },
      marcas: marcas.filter(m => m.activo).sort((a, b) => a.orden - b.orden).map(m => m.marca),
      marcas_grilla: grilla.filter(m => m.activo).sort((a, b) => a.orden - b.orden).map(m => m.marca),
    };
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.status(200).setHeader('Content-Type', 'application/json').send(JSON.stringify(out));
  } catch (e) {
    res.status(502).setHeader('Content-Type', 'application/json').send(JSON.stringify({ error: 'No se pudo leer la configuración' }));
  }
};
