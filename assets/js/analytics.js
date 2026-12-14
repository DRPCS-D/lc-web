// Estadísticas de uso propias (sin cookies ni datos personales). Cargar ANTES que los demás scripts.
// Expone lcTrack(tipo, datos); junta los eventos y los manda juntos a /api/evento.
(function () {
  const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const guardar = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const aleatorio = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('') + Date.now().toString(36);

  // ?interno=1 marca este navegador como interno (vendedores, equipo); ?interno=0 lo desmarca.
  const q = new URLSearchParams(location.search);
  if (q.get('interno') === '1') guardar('lc_interno', '1'); else if (q.get('interno') === '0') guardar('lc_interno', null);
  const interno = LS('lc_interno') === '1';

  let vid = LS('lc_vid'); if (!/^[a-z0-9]{8,40}$/.test(vid || '')) { vid = aleatorio(); guardar('lc_vid', vid); }
  // Navegador manejado por un programa (automatización) o sin idioma configurado, típico de los robots disimulados.
  const auto = navigator.webdriver === true || !(navigator.languages && navigator.languages.length);
  let nueva = false; try { if (!sessionStorage.getItem('lc_ses')) { sessionStorage.setItem('lc_ses', '1'); nueva = true; } } catch {}

  const pagina = (location.pathname.replace(/^\/+|\.html$|\/$/g, '') || 'inicio').split('/').pop();
  let cola = [], t = null;
  const mandar = () => {
    clearTimeout(t); t = null;
    if (!cola.length) return;
    const cuerpo = JSON.stringify({ eventos: cola.splice(0, 25), vid, interno, auto, ref: document.referrer, utm: q.get('utm_source') || '' });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon('/api/evento', new Blob([cuerpo], { type: 'text/plain' })))) fetch('/api/evento', { method: 'POST', body: cuerpo, keepalive: true }).catch(() => {}); } catch {}
    if (cola.length) mandar();
  };
  window.lcTrack = (tipo, d) => { cola.push({ tipo, pagina, ...d }); if (!t) t = setTimeout(mandar, 1200); };
  addEventListener('pagehide', mandar);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mandar(); });

  lcTrack('pagina', { nueva });

  // Clics en WhatsApp: se anota desde dónde.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    const lugar = a.id === 'consultar' ? 'ficha de producto' : a.closest('footer') ? 'pie' : a.closest('header') || a.closest('.bg-ink') ? 'cabecera' : a.classList.contains('fixed') ? 'botón flotante' : a.id === 'wa-lista' ? 'lista de precios' : 'otro';
    lcTrack('wa', { extra: lugar, producto: pagina === 'producto' ? q.get('cod') : null });
  });
})();
