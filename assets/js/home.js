configLista.then(function () {
  const $ = id => document.getElementById(id);
  // Marcas destacadas (de la web actual). Ajustar a mano; al hacer clic filtran el catálogo.
  const MARCAS_BASE = ['TOPPER', 'KELME', 'LIVE UP', 'ONEPRO', 'PATACHOCA', 'FREE WAY', 'PETITE JOLIE', 'MITCHELL & NESS', 'VITORIA', 'WORLD COLOR', 'MININAS', 'MOLTEN', 'RAINHA', 'RAMARIM', 'DANNA LU', 'STREET STAR', 'KGERON', 'PCH'];

  const MARCAS = (CONFIG.marcas || MARCAS_BASE).filter(m => !marcaOculta(m));
  $('cta-wa').href = waUrl('Hola, quiero abrir una cuenta mayorista.');

  // Banners de la portada: 1920x750 para escritorio y, opcional, 600x685 para celular (panel > Portada).
  // href: a dónde lleva al hacer clic (catálogo filtrado por marca, por ejemplo).
  const BANNERS_BASE = [
    { img: 'assets/img/banners/ramarim.webp', alt: 'Ramarim — nueva colección', href: 'catalogo.html?marca=RAMARIM' },
  ];
  const BANNERS = CONFIG.banners ? CONFIG.banners.map(b => ({ img: b.imagen, movil: b.imagen_movil, alt: b.alt, href: b.href })) : BANNERS_BASE;
  (function banner() {
    const track = $('banner-track'), dots = $('banner-dots'), n = BANNERS.length;
    track.innerHTML = BANNERS.map((b, i) => `<a href="${b.href}" class="w-full shrink-0 self-center block" aria-label="${esc(b.alt)}" ${i ? 'tabindex="-1"' : ''}><picture>${b.movil ? `<source media="(max-width: 639px)" srcset="${b.movil}">` : ''}<img src="${b.img}" alt="${esc(b.alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} class="w-full h-auto min-h-[200px] object-cover"></picture></a>`).join('');
    if (n < 2) return;
    let i = 0, t;
    const go = k => { i = (k + n) % n; track.style.transform = `translateX(-${i * 100}%)`; [...dots.children].forEach((d, j) => d.classList.toggle('bg-white', j === i)); };
    dots.innerHTML = BANNERS.map((b, j) => `<button type="button" aria-label="Banner ${j + 1}" data-i="${j}" class="w-2.5 h-2.5 rounded-full bg-white/50 border border-white/70"></button>`).join('');
    ['banner-prev', 'banner-next', 'banner-dots'].forEach(id => $(id).classList.remove('hidden'));
    $('banner-prev').onclick = () => { go(i - 1); reiniciar(); };
    $('banner-next').onclick = () => { go(i + 1); reiniciar(); };
    dots.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { go(+b.dataset.i); reiniciar(); } };
    const reiniciar = () => { clearInterval(t); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(() => go(i + 1), 6000); };
    go(0); reiniciar();
  })();

  // Enlace y foto de fondo de los cuadros de categorías (panel > Portada). Sin cargar, queda el de index.html y el fondo de color.
  document.querySelectorAll('[data-tile]').forEach(a => {
    const enlace = (CONFIG.enlaces || {})[a.dataset.tile]; if (enlace) a.setAttribute('href', enlace);
    const url = (CONFIG.tiles || {})[a.dataset.tile]; if (!url) return;
    const img = new Image(); img.alt = ''; img.className = 'tile-bg'; img.loading = 'lazy'; img.decoding = 'async'; img.src = url;
    const sombra = document.createElement('span'); sombra.className = 'tile-sombra';
    a.prepend(sombra); a.prepend(img);
  });

  const marcaLink = m => `catalogo.html?marca=${encodeURIComponent(m)}`;
  const nombreDe = nombreMarca;
  // Cinta: logo de cada marca (panel > Marcas) en gris, a color al pasar el mouse; sin logo, el nombre en texto.
  const cinta = MARCAS.map(m => {
    const i = infoMarca(m), n = esc(nombreDe(m));
    return i.logo
      ? `<a href="${marcaLink(m)}" class="shrink-0 flex items-center grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition" aria-label="${n}"><img src="${esc(i.logo)}" alt="${n}" loading="lazy" class="h-10 w-auto max-w-[9rem] object-contain"></a>`
      : `<a href="${marcaLink(m)}" class="shrink-0 hover:text-brand transition-colors whitespace-nowrap">${n}</a>`;
  }).join('');
  $('cinta').innerHTML = cinta + cinta; // duplicado para el bucle continuo
  $('cinta').querySelectorAll('a').forEach((a, i) => { if (i >= MARCAS.length) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); } });
  $('marcas-grid').innerHTML = (CONFIG.marcasGrilla || MARCAS).filter(m => !marcaOculta(m)).map(tarjetaMarca).join('');

  // Nuevos ingresos: lo comprado más recientemente primero, con un máximo de 2 tarjetas por marca para que no domine una sola.
  const POR_MARCA = CONFIG.nuevos.por_marca, TOTAL_NUEVOS = CONFIG.nuevos.total;
  // Tarjetas por fila de una grilla (2 o 4): se muestran filas completas.
  const columnas = id => Math.max(1, getComputedStyle($(id)).gridTemplateColumns.split(' ').filter(Boolean).length);
  const filasCompletas = (lista, cols) => lista.length > cols ? lista.slice(0, lista.length - (lista.length % cols)) : lista;
  $('nuevos').innerHTML = skeletons(TOTAL_NUEVOS);
  pagina({ size: Math.min(100, CONFIG.nuevos.pool), orden: 'nuevos' }).then(r => {
    const cuenta = {}, sel = [], todas = porColor(r.items), cols = columnas('nuevos');
    for (const t of todas) {
      if ((cuenta[t.marca] = (cuenta[t.marca] || 0) + 1) > POR_MARCA) continue;
      sel.push(t); if (sel.length >= TOTAL_NUEVOS) break;
    }
    // Si la última fila quedó a medias, se completa con los siguientes (aunque pasen el tope por marca) y, si no alcanzan, se recorta.
    for (const t of todas) { if (sel.length % cols === 0 || sel.length >= TOTAL_NUEVOS) break; if (!sel.includes(t)) sel.push(t); }
    sel.splice(0, sel.length, ...filasCompletas(sel, cols));
    if (!sel.length) return $('nuevos-sec').classList.add('hidden');
    $('nuevos').innerHTML = sel.map(cardApi).join('');
  }).catch(() => $('nuevos-sec').classList.add('hidden'));

  // Productos reales desde la API (orden: más vendidos)
  $('destacados').innerHTML = skeletons(8);
  // Por cada marca configurada se eligen al azar (distinto en cada visita) N productos distintos entre sus ~30 más vendidos.
  const DEST = CONFIG.destacados, azar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const marcasDest = (DEST.marcas || []).filter(m => !marcaOculta(m));
  (marcasDest.length
    ? Promise.all(marcasDest.map(m => pagina({ size: 20, marca: m }).then(r => {
        const vistos = new Set(), out = [];
        for (const t of azar(porColor(r.items))) { if (vistos.has(t.id)) continue; vistos.add(t.id); out.push(t); if (out.length >= DEST.por_marca) break; }
        return out;
      }).catch(() => []))).then(ls => {
        // Se intercalan las marcas (una de cada una por vuelta) para que no queden agrupadas.
        const sel = [], max = Math.max(0, ...ls.map(l => l.length));
        for (let i = 0; i < max; i++) ls.forEach(l => { if (l[i]) sel.push(l[i]); });
        return sel;
      })
    : pagina({ size: 12 }).then(r => porColor(r.items.filter(p => p.imagen)).slice(0, 8))
  ).then(sel => {
    const dest = filasCompletas(sel, columnas('destacados'));
    if (!sel.length) throw new Error('vacio');
    $('destacados').innerHTML = dest.map(cardApi).join('');
  }).catch(() => {
    $('destacados').innerHTML = '';
    $('destacados-err').classList.remove('hidden');
  });
});
