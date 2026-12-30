// Reglas que dependen de la fecha: temporada según la estación y antigüedad de la compra.
// Las usan el servidor (api/config.js) y el panel (admin.html), para que calculen lo mismo.
(function (raiz) {
  // Comienzo de cada estación en Paraguay (mes-día).
  const INICIOS = { otono: '03-21', invierno: '06-21', primavera: '09-21', verano: '12-21' };
  const NOMBRES = { otono: 'Otoño', invierno: 'Invierno', primavera: 'Primavera', verano: 'Verano' };
  // Qué temporada de producto se apaga en cada estación. «Atemporada» se muestra siempre.
  const APAGADAS = { otono: [], primavera: [], verano: ['INVIERNO'], invierno: ['VERANO'] };
  // Si no se configuró nada: productos comprados en los últimos 32 meses (a diciembre 2026, desde abril 2024).
  const MESES = 32;

  const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  function estacion(fecha, inicios) {
    const i = { ...INICIOS, ...(inicios || {}) }, md = fecha.slice(5);
    const orden = Object.keys(INICIOS).sort((a, b) => i[a].localeCompare(i[b]));
    // Antes del primer comienzo del año todavía corre la última estación del año anterior.
    return orden.filter(k => i[k] <= md).pop() || orden[orden.length - 1];
  }

  // cfg: tabla «config» como objeto clave → valor.
  function temporadasOcultas(cfg, fecha = hoy()) {
    const a = cfg.temporadas_auto || {};
    if (a.auto === false) return Array.isArray(cfg.temporadas_ocultas) ? cfg.temporadas_ocultas : [];
    return APAGADAS[estacion(fecha, a.inicios)];
  }

  const mesesCompra = cfg => (cfg.compra && 'meses' in cfg.compra ? cfg.compra.meses : MESES);

  // Primer día del mes a partir del cual se muestran las compras ('' = sin límite).
  function compraDesde(cfg, fecha = hoy()) {
    const n = mesesCompra(cfg);
    if (!n) return '';
    const total = Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1 - n;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`;
  }

  const api = { INICIOS, NOMBRES, hoy, estacion, temporadasOcultas, mesesCompra, compraDesde };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.ReglasFecha = api;
})(this);
