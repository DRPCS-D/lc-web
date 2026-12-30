// Proxy de servidor hacia la API mayorista (Supabase). La contraseña vive solo en variables de entorno:
//   SUPABASE_URL (opcional), SUPABASE_ANON_KEY, API_MAYORISTA_PW
// El navegador llama: GET /api/mayorista?fn=page|filters&a=<JSON con los argumentos>
const FUNCIONES = {
  page: { rpc: 'get_products_page_mayorista', permitidos: ['p_page', 'p_size', 'p_search', 'p_marca', 'p_grupo', 'p_sucursales', 'p_excluir_subgrupos', 'p_excluir_temporadas', 'p_orden'] },
  filters: { rpc: 'get_products_filters_mayorista', permitidos: [] },
};
const URL_BASE = process.env.SUPABASE_URL || 'https://hyjshnfeioabpqqlvmmt.supabase.co';

// Panel > Reglas > Precios. Si están ocultos, se quitan acá: tampoco quedan en la respuesta que recibe el navegador.
const CONFIG_URL = process.env.CONFIG_SUPABASE_URL || 'https://gfpjwvnblglbgiszcwzn.supabase.co';
const CONFIG_KEY = process.env.CONFIG_SUPABASE_KEY || 'sb_publishable_0LIc_7obEVolt_6lvpVLiw_deAt05Vq';
let memo = { valor: null, hasta: 0 };
async function preciosOcultos() {
  if (Date.now() < memo.hasta) return memo.valor;
  try {
    const r = await fetch(`${CONFIG_URL}/rest/v1/config?clave=eq.ocultar_precios&select=valor`, { headers: { apikey: CONFIG_KEY, Authorization: `Bearer ${CONFIG_KEY}` } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const [fila] = await r.json();
    memo = { valor: !!fila && fila.valor === true, hasta: Date.now() + 30000 };
  } catch {
    // Sin respuesta: se usa el último valor conocido; si no hay ninguno, se ocultan.
    return memo.valor !== false;
  }
  return memo.valor;
}
const sinPrecios = texto => JSON.stringify(JSON.parse(texto, (k, v) => (/precio/i.test(k) ? undefined : v)));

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

  // «sp=1» lo agrega la web cuando están ocultos, para no recibir una respuesta con precios guardada en caché.
  const ocultar = req.query.sp === '1' || await preciosOcultos();
  if (ocultar && /^precio_/.test(args.p_orden || '')) delete args.p_orden;

  try {
    const r = await fetch(`${URL_BASE}/rest/v1/rpc/${f.rpc}`, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const texto = await r.text();
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(r.ok ? 200 : (r.status === 403 ? 502 : r.status)).setHeader('Content-Type', 'application/json').send(r.ok ? (ocultar ? sinPrecios(texto) : texto) : JSON.stringify({ error: 'Error de la API (' + r.status + ')' }));
  } catch {
    res.status(502).json({ error: 'No se pudo contactar la API' });
  }
};
