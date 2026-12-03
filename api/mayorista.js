// Proxy de servidor hacia la API mayorista (Supabase). La contraseña vive solo en variables de entorno:
//   SUPABASE_URL (opcional), SUPABASE_ANON_KEY, API_MAYORISTA_PW
// El navegador llama: GET /api/mayorista?fn=page|filters&a=<JSON con los argumentos>
const FUNCIONES = {
  page: { rpc: 'get_products_page_mayorista', permitidos: ['p_page', 'p_size', 'p_search', 'p_marca', 'p_grupo', 'p_sucursales', 'p_excluir_subgrupos', 'p_orden'] },
  filters: { rpc: 'get_products_filters_mayorista', permitidos: [] },
};
const URL_BASE = process.env.SUPABASE_URL || 'https://hyjshnfeioabpqqlvmmt.supabase.co';

module.exports = async function handler(req, res) {
  const f = FUNCIONES[req.query && req.query.fn];
  if (!f) return res.status(400).json({ error: 'Función no válida' });
  if (!process.env.SUPABASE_ANON_KEY || !process.env.API_MAYORISTA_PW) return res.status(500).json({ error: 'Faltan variables de entorno del servidor' });

  let a = {};
  try { a = req.query.a ? JSON.parse(req.query.a) : {}; } catch { return res.status(400).json({ error: 'Argumentos inválidos' }); }
  const args = { pw: process.env.API_MAYORISTA_PW };
  for (const k of f.permitidos) if (a[k] !== undefined && a[k] !== null && a[k] !== '') args[k] = a[k];
  if (args.p_size) args.p_size = Math.min(100, Math.max(1, Number(args.p_size) || 24));
  if (args.p_page) args.p_page = Math.max(1, Number(args.p_page) || 1);

  try {
    const r = await fetch(`${URL_BASE}/rest/v1/rpc/${f.rpc}`, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const texto = await r.text();
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(r.ok ? 200 : (r.status === 403 ? 502 : r.status)).setHeader('Content-Type', 'application/json').send(r.ok ? texto : JSON.stringify({ error: 'Error de la API (' + r.status + ')' }));
  } catch {
    res.status(502).json({ error: 'No se pudo contactar la API' });
  }
};
