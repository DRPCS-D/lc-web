// Recibe eventos de uso de la web (páginas, productos, búsquedas…) y los guarda con la función registrar_eventos de Supabase.
// Agrega lo que solo se sabe del lado del servidor: si es un robot, el tipo de dispositivo y el origen de la visita.
// No guarda IP ni datos personales. Variables opcionales: CONFIG_SUPABASE_URL, CONFIG_SUPABASE_KEY (clave publishable).
const URL_BASE = process.env.CONFIG_SUPABASE_URL || 'https://gfpjwvnblglbgiszcwzn.supabase.co';
const KEY = process.env.CONFIG_SUPABASE_KEY || 'sb_publishable_0LIc_7obEVolt_6lvpVLiw_deAt05Vq';

// Programas que se identifican como tales. Con nombres precisos a propósito: los navegadores de las apps (LinkedIn, X,
// Pinterest, DuckDuckGo, Yandex…) llevan el nombre de la app y son personas; «Cubot» es una marca de celulares.
const BOT = /(?<!cu)bot|crawl|spider|slurp|\+https?:\/\/|facebookexternalhit|meta-external|^whatsapp\/|pinterest\/0\.|slack-imgproxy|embedly|google-inspectiontool|googleother|google-read-aloud|google web preview|mediapartners-google|bingpreview|chatgpt-user|perplexity-user|headless|phantomjs|selenium|puppeteer|playwright|lighthouse|gtmetrix|pingdom|uptime|monitor|curl\/|wget\/|python|java\/|httpclient|axios|node-fetch|go-http|scrapy|semrush|ahrefs|vercel/i;
const dispositivo = ua => /ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'movil' : 'pc';
const TIPOS = new Set(['pagina', 'producto', 'cotizar', 'envio', 'envio_item', 'busqueda', 'filtro', 'wa']);

function origen(ref, utm) {
  const u = String(utm || '').toLowerCase().trim();
  if (u) return u.slice(0, 40);
  let h = '';
  try { h = new URL(ref).hostname.toLowerCase(); } catch { return 'Directo'; }
  if (!h || /lacostasrl\.com\.py$|vercel\.app$|^localhost$/.test(h)) return 'Directo';
  if (/google\./.test(h)) return 'Google';
  if (/bing\.|yahoo\.|duckduckgo|ecosia|yandex/.test(h)) return 'Otros buscadores';
  if (/facebook|fb\.com|fb\.me/.test(h)) return 'Facebook';
  if (/instagram/.test(h)) return 'Instagram';
  if (/whatsapp|wa\.me/.test(h)) return 'WhatsApp';
  if (/tiktok/.test(h)) return 'TikTok';
  if (/youtube|youtu\.be/.test(h)) return 'YouTube';
  if (/^t\.co$|twitter|^x\.com$/.test(h)) return 'X';
  return h.replace(/^www\./, '').slice(0, 60);
}

const leerCuerpo = req => new Promise(res => {
  if (req.body !== undefined && req.body !== null) return res(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
  let s = ''; req.on('data', c => { s += c; if (s.length > 20000) req.destroy(); }); req.on('end', () => res(s)); req.on('error', () => res(''));
});

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  try {
    const b = JSON.parse(await leerCuerpo(req) || '{}');
    const ua = String(req.headers['user-agent'] || '');
    // «auto» lo manda la web cuando el navegador está manejado por un programa, aunque se presente como uno normal.
    const bot = !ua || BOT.test(ua) || b.auto === true, disp = dispositivo(ua), vid = /^[a-z0-9]{8,40}$/.test(b.vid || '') ? b.vid : null;
    const eventos = (Array.isArray(b.eventos) ? b.eventos : []).slice(0, 25).filter(e => e && TIPOS.has(e.tipo)).map(e => ({
      ...e, vid, bot, interno: b.interno === true, dispositivo: disp, origen: e.nueva ? origen(b.ref, b.utm) : null,
    }));
    if (eventos.length) {
      const r = await fetch(`${URL_BASE}/rest/v1/rpc/registrar_eventos`, {
        method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: eventos }),
      });
      if (!r.ok) { res.statusCode = 502; return res.end(); }
    }
    res.statusCode = 204; res.end();
  } catch { res.statusCode = 400; res.end(); }
};
