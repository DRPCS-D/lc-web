(function () {
  const $ = id => document.getElementById(id);
  const root = $('lista');
  const sinFoto = '<span class="material-symbols-outlined text-neutral-300 text-[32px]">image_not_supported</span>';

  function pintar() {
    const items = carrito.leer();
    if (!items.length) {
      // Vacía: mini tutorial con una tarjeta de ejemplo (solo dibujo, no es clickeable) que muestra dónde está el botón «+».
      const paso = (n, t) => `<li class="flex items-start gap-3"><span class="shrink-0 w-6 h-6 rounded-full bg-brand text-white text-xs font-black flex items-center justify-center">${n}</span><span>${t}</span></li>`;
      root.innerHTML = `<div class="border-2 border-dashed border-line rounded-md p-6 md:p-10">
        <div class="text-center">
          <span class="material-symbols-outlined text-brand text-[40px]">local_shipping</span>
          <h2 class="text-xl font-black mt-1">Tu cotización está vacía</h2>
          <p class="text-muted mt-1">Así se agrega un producto:</p>
        </div>
        <div class="mt-6 grid md:grid-cols-2 gap-8 items-center max-w-3xl mx-auto">
          <div aria-hidden="true" class="pointer-events-none select-none max-w-[260px] w-full mx-auto">
            <article class="bg-white border border-line rounded-card overflow-hidden flex flex-col shadow-sm">
              <div class="relative aspect-square bg-soft flex items-center justify-center"><span class="material-symbols-outlined text-neutral-300 text-[64px]">steps</span>
                <span class="absolute bottom-2 right-2 w-10 h-10"><span class="absolute inset-0 rounded-full bg-brand/40 animate-ping"></span><span class="relative w-10 h-10 rounded-full bg-white text-brand ring-2 ring-brand shadow-md flex items-center justify-center"><span class="material-symbols-outlined text-[20px]">add</span></span></span>
              </div>
              <div class="p-3"><p class="text-[11px] font-bold uppercase tracking-wider text-brand">Marca</p><p class="font-bold text-sm uppercase">Producto de ejemplo</p><p class="text-xs text-muted">REF: 0000 · Color: Negro</p></div>
            </article>
            <p class="text-center text-xs font-bold text-brand mt-2 flex items-center justify-center gap-1">↑ Este botón</p>
          </div>
          <ol class="flex flex-col gap-4 text-sm">
            ${paso(1, 'Tocá el <b>+</b> en cada producto que te interese. Cambia a ✓ cuando se agrega.')}
            ${paso(2, 'Volvé acá para revisar tu lista.')}
            ${paso(3, 'Tocá <b>Enviar PDF</b> y un asesor te responde por WhatsApp con precios y condiciones.')}
          </ol>
        </div>
        <div class="text-center"><a href="catalogo.html" class="inline-block mt-8 bg-brand text-white font-bold rounded-full px-6 py-2.5 hover:bg-brand-dark">Ver catálogo</a></div></div>`;
      return;
    }
    root.innerHTML = `
      <div class="flex items-center justify-between gap-3 mb-3">
        <p class="font-bold">${items.length} producto${items.length === 1 ? '' : 's'}</p>
        <button id="vaciar" type="button" class="text-sm font-bold text-brand hover:underline">Vaciar cotización</button>
      </div>
      <ul class="border border-line rounded-md divide-y divide-line">${items.map(it => `
        <li class="flex items-center gap-4 p-3">
          <a href="producto.html?cod=${encodeURIComponent(it.id)}" class="shrink-0 w-20 h-20 bg-white border border-line rounded-md flex items-center justify-center overflow-hidden">${it.img ? `<img src="${esc(it.img)}" alt="" referrerpolicy="no-referrer" class="w-full h-full object-contain p-1">` : sinFoto}</a>
          <div class="flex-1 min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-brand">${esc(it.marca)}</p>
            <a href="producto.html?cod=${encodeURIComponent(it.id)}" class="font-bold text-sm uppercase hover:text-brand block truncate">${esc(it.nombre)}</a>
            <p class="text-xs text-muted">REF: ${esc(it.id)}${it.color && it.color !== 'DVS' ? ` · Color: ${esc(cap(it.color))}` : ''}</p>
          </div>
          <button type="button" data-quitar="${esc(claveCarrito(it.id, it.color))}" aria-label="Quitar de la cotización" class="p-2 text-muted hover:text-brand"><span class="material-symbols-outlined">delete</span></button>
        </li>`).join('')}</ul>
      <div class="mt-6 flex flex-col sm:flex-row gap-3">
        <button id="enviar" type="button" class="flex-1 bg-brand text-white font-extrabold rounded-full px-6 py-3.5 flex items-center justify-center gap-2 hover:bg-brand-dark transition-colors"><span class="material-symbols-outlined">picture_as_pdf</span>Enviar PDF</button>
        <a href="catalogo.html" class="border-2 border-line font-bold rounded-full px-6 py-3.5 text-center hover:border-brand hover:text-brand transition-colors">Seguir viendo productos</a>
      </div>
      <p id="estado" class="text-sm text-muted mt-3" role="status"></p>`;
  }

  root.addEventListener('click', e => {
    const q = e.target.closest('[data-quitar]');
    if (q) { carrito.quitar(q.dataset.quitar); pintar(); return; }
    if (e.target.closest('#vaciar')) { if (confirm('¿Vaciar la cotización?')) { carrito.vaciar(); pintar(); } return; }
    if (e.target.closest('#enviar')) enviar();
  });

  // ---------- PDF ----------
  const cargar = url => new Promise(res => {
    if (!url) return res(null);
    const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
    im.onload = () => {
      try {
        const c = document.createElement('canvas'), S = 400; c.width = c.height = S;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
        const k = Math.min(S / im.width, S / im.height) * .94, w = im.width * k, h = im.height * k;
        g.drawImage(im, (S - w) / 2, (S - h) / 2, w, h); res(c.toDataURL('image/jpeg', .85));
      } catch { res(null); }
    };
    im.onerror = () => res(null); im.src = url;
  });
  const logoPng = () => new Promise(res => {
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = 800; c.height = 98; const g = c.getContext('2d'); g.fillStyle = '#9f1814'; g.fillRect(0, 0, 800, 98); g.drawImage(im, 0, 0, 800, 98); res(c.toDataURL('image/jpeg', .92)); };
    im.onerror = () => res(null); im.src = 'assets/img/logo.svg';
  });

  // Datos frescos (colores y talles con stock) de cada producto del carrito, de a 5 por vez.
  async function detalles(items) {
    const out = new Array(items.length).fill(null);
    for (let i = 0; i < items.length; i += 5) {
      await Promise.all(items.slice(i, i + 5).map((it, k) => productoPorCodigo(it.id).then(d => { out[i + k] = d; }).catch(() => {})));
    }
    return out;
  }
  const fotoColor = (it, d) => { const c = d && d.colores.find(x => x.nombre === it.color); return (c && c.img) || it.img || (d && d.imagen) || null; };
  const cap = t => { t = String(t || '').trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

  async function crearPdf(items, det) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const [logo, ...fotos] = await Promise.all([logoPng(), ...items.map((it, i) => cargar(fotoColor(it, det[i])))]);
    const W = 210, M = 14, TX = M + 30, ANCHO = W - M - TX, TOP = 44, MAX_Y = 282, LH = 4.3;
    const cabecera = primera => {
      doc.setFillColor(159, 24, 20); doc.rect(0, 0, W, 28, 'F');
      if (logo) doc.addImage(logo, 'JPEG', M, 10.5, 48.7, 5.97);
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
      doc.text('LISTA DE PRODUCTOS', W - M, 12, { align: 'right' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text(new Date().toLocaleDateString('es-PY', { day: '2-digit', month: 'long', year: 'numeric' }), W - M, 18, { align: 'right' });
      if (primera) {
        doc.setTextColor(26, 26, 26); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
        doc.text(`${items.length} producto${items.length === 1 ? '' : 's'} seleccionado${items.length === 1 ? '' : 's'}`, M, 38);
      }
    };
    // Cada producto se arma como una lista de líneas {t: texto, e: estilo} para medir su alto antes de dibujarlo.
    const lineas = (it, d) => {
      const L = [];
      doc.setFontSize(10.5); doc.setFont('helvetica', 'bold');
      L.push({ t: String(it.marca || '').toUpperCase(), e: 'marca' });
      doc.splitTextToSize(String(it.nombre || '').toUpperCase(), ANCHO).slice(0, 2).forEach(t => L.push({ t, e: 'nombre' }));
      const meta = ['REF: ' + it.id, d && d.genero, d && d.subgrupo && cap(d.subgrupo)].filter(Boolean).join('  ·  ');
      L.push({ t: meta, e: 'meta' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      if (!d) L.push({ t: 'Consultar colores y talles por WhatsApp.', e: 'meta' });
      else {
        // Solo el color que eligió el cliente (si no se guardó color, el primero con stock).
        const elegido = d.colores.find(c => c.nombre === it.color) || d.colores.find(c => c.stock > 0) || d.colores[0];
        const unico = elegido && elegido.nombre === 'DVS';
        if (!elegido || elegido.stock <= 0) L.push({ t: (elegido && !unico ? 'Color ' + cap(elegido.nombre) + ': ' : '') + 'sin stock en este momento.', e: 'aviso' });
        else {
          if (!unico) L.push({ t: 'Color: ' + cap(elegido.nombre), e: 'color' });
          const t = elegido.talles.filter(x => x.stock > 0).map(x => x.talle);
          const txt = t.length === 1 && t[0] === 'Único' ? 'Talle único' : 'Talles disponibles: ' + (t.join(', ') || 'consultar');
          doc.splitTextToSize(txt, ANCHO).slice(0, 3).forEach(x => L.push({ t: x, e: 'dato' }));
        }
      }
      return L;
    };
    cabecera(true);
    let y = TOP;
    items.forEach((it, i) => {
      const L = lineas(it, det[i]);
      const alto = Math.max(26, L.length * LH + 4);
      if (y + alto > MAX_Y) { doc.addPage(); cabecera(false); y = 40; }
      doc.setDrawColor(230, 230, 230); doc.line(M, y - 2, W - M, y - 2);
      if (fotos[i]) doc.addImage(fotos[i], 'JPEG', M, y, 26, 26);
      else { doc.setDrawColor(230, 230, 230); doc.rect(M, y, 26, 26); }
      let ty = y + 3;
      L.forEach(l => {
        if (l.e === 'marca') { doc.setTextColor(159, 24, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); }
        else if (l.e === 'nombre') { doc.setTextColor(26, 26, 26); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); }
        else if (l.e === 'aviso') { doc.setTextColor(159, 24, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); }
        else if (l.e === 'color') { doc.setTextColor(26, 26, 26); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); }
        else if (l.e === 'dato') { doc.setTextColor(26, 26, 26); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); }
        else { doc.setTextColor(102, 102, 102); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); }
        doc.text(l.t, TX, ty + 2); ty += LH;
      });
      y += alto + 2;
    });
    const n = doc.getNumberOfPages();
    for (let p = 1; p <= n; p++) {
      doc.setPage(p); doc.setFontSize(8); doc.setTextColor(102, 102, 102);
      doc.text(`La Costa SRL · ${LC.ciudad} · WhatsApp ${fmtWa(LC.wa)} · ${LC.email}`, M, 290);
      doc.text(`Página ${p} de ${n}`, W - M, 290, { align: 'right' });
    }
    return doc;
  }

  async function enviar() {
    const btn = $('enviar'), est = $('estado'), items = carrito.leer();
    if (!items.length) return;
    btn.disabled = true; btn.classList.add('opacity-60'); est.textContent = 'Generando el PDF…';
    try {
      est.textContent = 'Consultando disponibilidad…';
      const det = await detalles(items);
      est.textContent = 'Generando el PDF…';
      const doc = await crearPdf(items, det);
      if (window.lcTrack) { lcTrack('envio', { extra: String(items.length) }); items.forEach(i => lcTrack('envio_item', { producto: i.id, nombre: i.nombre, marca: i.marca, color: i.color })); }
      const nombre = 'Pedido-La-Costa-' + new Date().toISOString().slice(0, 10) + '.pdf';
      const blob = doc.output('blob');
      const lista = items.slice(0, 25).map(i => `- ${[i.id, i.color, i.marca].filter(Boolean).join(' · ')}`).join('\n') + (items.length > 25 ? `\n… y ${items.length - 25} más (ver PDF)` : '');
      const texto = `Hola, les envío mi lista de ${items.length} producto${items.length === 1 ? '' : 's'} para cotizar por mayor (PDF adjunto):\n${lista}`;
      const file = new File([blob], nombre, { type: 'application/pdf' });
      const movil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (movil && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text: texto }); est.textContent = 'Elegí WhatsApp y el contacto de La Costa para enviar el PDF.'; return; }
        catch (e) { if (e.name === 'AbortError') { est.textContent = ''; return; } }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const wa = waUrl(texto);
      est.innerHTML = `PDF descargado. En WhatsApp, <b>adjuntá el archivo ${esc(nombre)}</b> al chat. <a href="${wa}" target="_blank" rel="noopener" class="text-brand font-bold underline">Abrir WhatsApp</a>`;
      window.open(wa, '_blank', 'noopener');
    } catch (e) {
      est.textContent = 'No se pudo generar el PDF. Probá de nuevo.';
    } finally { btn.disabled = false; btn.classList.remove('opacity-60'); }
  }

  pintar();
  window.addEventListener('carrito', pintar);
})();
