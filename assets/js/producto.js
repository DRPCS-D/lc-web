(function () {
  const $ = id => document.getElementById(id);
  const cod = new URLSearchParams(location.search).get('cod');
  const root = $('detalle');

  const noEncontrado = msg => {
    root.innerHTML = `<div class="text-center py-16 border-2 border-dashed border-line rounded-card">
      <span class="material-symbols-outlined text-brand text-[48px]">search_off</span>
      <h1 class="text-xl font-extrabold mt-2">${msg}</h1>
      <a href="catalogo.html" class="inline-block mt-4 bg-brand text-white font-bold rounded-full px-6 py-2.5">Volver al catálogo</a></div>`;
  };

  if (!cod) return noEncontrado('Producto no encontrado');
  root.innerHTML = skeletonFicha();
  productoPorCodigo(cod).then(mostrar).catch(() => noEncontrado('No se pudo cargar el producto'));

  function mostrar(p) {
    if (!p) return noEncontrado('Producto no encontrado');
    document.title = p.nombre + ' — La Costa SRL';
    const cat = CATEGORIAS[p.categoria];
    const conStock = p.colores.filter(c => c.stock > 0);
    const lista = conStock.length ? conStock : p.colores;
    if (!lista.length) return noEncontrado('Producto sin stock disponible');
    const filas = [['Marca', p.marca], ['Referencia', p.ref], ['Categoría', cat], ['Tipo', p.subgrupo.toLowerCase()], ['Género / edad', p.genero]];
    const colorQ = new URLSearchParams(location.search).get('color');
    const st = { color: lista.find(c => c.nombre === colorQ) || lista[0], qty: {} };
    const unico = p.colores.length === 1 && p.colores[0].nombre === 'DVS';

    root.innerHTML = `
      <nav class="text-xs text-muted flex flex-wrap gap-2" aria-label="Migas de pan">
        <a href="index.html" class="hover:text-brand">Inicio</a><span>/</span>
        <a href="catalogo.html" class="hover:text-brand">Catálogo</a><span>/</span>
        <a href="catalogo.html?cat=${p.categoria}" class="hover:text-brand">${cat}</a><span>/</span>
        <span class="text-ink font-semibold">${esc(p.nombre)}</span>
      </nav>
      <div class="grid lg:grid-cols-2 gap-8 mt-5">
        <div class="bg-white rounded-card aspect-square overflow-hidden border border-line"><div id="foto" class="w-full h-full"></div></div>
        <div class="flex flex-col gap-5">
          <div>
            <a href="catalogo.html?marca=${encodeURIComponent(p.marca)}" class="text-xs font-bold uppercase tracking-wider text-brand hover:underline">${esc(p.marca)}</a>
            <h1 class="text-3xl md:text-4xl font-black uppercase tracking-tight leading-none mt-1">${esc(p.nombre)}</h1>
            <p class="text-sm text-muted mt-2">REF: ${esc(p.ref)}</p>
          </div>
          <div class="bg-soft border border-line rounded-2xl p-4 flex items-center gap-3">
            <span class="material-symbols-outlined text-brand">sell</span>
            <div><p class="text-[11px] font-bold uppercase tracking-wider text-muted">Precio mayorista (unidad)</p>${precioHtml(p.precio, true)}<p id="disp" class="text-xs text-muted flex items-center gap-2"></p></div>
          </div>
          ${unico ? '' : `<div>
            <div class="flex items-center justify-between mb-2"><h2 class="font-extrabold text-sm uppercase tracking-wide text-brand">Color</h2><span id="color-sel" class="text-xs text-muted uppercase"></span></div>
            <div id="colores" class="flex flex-wrap gap-2"></div></div>`}
          <div>
            <div class="flex items-center justify-between mb-2"><h2 class="font-extrabold text-sm uppercase tracking-wide text-brand">Talles y cantidades a consultar</h2><span id="total-sel" class="text-xs text-muted"></span></div>
            <div id="talles" class="grid grid-cols-3 sm:grid-cols-4 gap-2"></div>
            <p class="text-xs text-muted mt-2">Indicá cuántos pares/unidades querés de cada talle. Máximo según stock.</p>
          </div>
          <div class="flex flex-col sm:flex-row gap-2">
            <button type="button" id="agregar" class="flex-1 border-2 border-brand text-brand font-extrabold rounded-full px-6 py-3.5 flex items-center justify-center gap-2 hover:bg-brand hover:text-white transition-colors"><span class="material-symbols-outlined">add_shopping_cart</span>Agregar al carrito</button>
                        <a id="consultar" href="#" target="_blank" rel="noopener" class="flex-1 bg-brand text-white font-extrabold rounded-full px-6 py-3.5 flex items-center justify-center gap-2 hover:bg-brand-dark transition-colors"><span class="material-symbols-outlined">chat</span>Pedir por WhatsApp</a>
          </div>
          <ul class="grid sm:grid-cols-3 gap-2 text-xs font-semibold text-muted">
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-brand">local_shipping</span>Entregas ágiles</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-brand">inventory_2</span>Stock preparado</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-brand">support_agent</span>Atención personalizada</li>
          </ul>
          <div class="border border-line rounded-card">
            <h2 class="font-extrabold text-sm uppercase tracking-wide text-brand px-5 pt-4">Detalles</h2>
            <dl class="p-5 pt-2 text-sm">${filas.map(([k, v]) => `<div class="flex justify-between gap-4 py-2 border-b border-line last:border-0"><dt class="text-muted">${k}</dt><dd class="font-semibold text-right capitalize">${esc(v)}</dd></div>`).join('')}</dl>
          </div>
        </div>
      </div>`;

    const totalQ = () => Object.values(st.qty).reduce((a, b) => a + b, 0);
    const consulta = () => waUrl(`Hola La Costa, me interesa por mayor: ${p.nombre} (${p.marca}) REF ${p.ref}` + (st.color.nombre !== 'DVS' ? `, color ${st.color.nombre}` : '') + (totalQ() ? ', talles: ' + Object.entries(st.qty).map(([t, q]) => t + ' x' + q).join(', ') : '') + '. ¿Me confirman disponibilidad y condiciones?');

    function pintar() {
      const c = st.color, img = c.imgGrande || c.img;
      $('foto').innerHTML = img ? `<img src="${img}" alt="${esc(p.nombre)}" referrerpolicy="no-referrer" class="w-full h-full object-contain p-3">` : SIN_FOTO;
      $('disp').innerHTML = c.stock > 0 ? `<span class="w-2 h-2 rounded-full ${c.stock <= 10 ? 'bg-orange-500' : 'bg-emerald-500'}"></span>${c.stock <= 10 ? 'Últimas unidades' : 'Stock disponible'} (${c.stock} u.)` : '<span class="w-2 h-2 rounded-full bg-red-500"></span>Agotado';
      $('talles').innerHTML = c.talles.map(t => `<label class="border ${t.stock > 0 ? 'border-line' : 'border-line opacity-40'} rounded-xl p-2 text-center">
          <span class="block text-sm font-bold">${esc(t.talle)}</span><span class="block text-[10px] text-muted mb-1">${t.stock > 0 ? t.stock + ' disp.' : 'agotado'}</span>
          <input type="number" min="0" max="${t.stock}" value="${st.qty[t.talle] || ''}" placeholder="0" data-t="${esc(t.talle)}" ${t.stock > 0 ? '' : 'disabled'} aria-label="Cantidad talle ${esc(t.talle)}" class="w-full text-center border border-line rounded-lg py-1 text-sm focus:outline-none focus:border-brand"></label>`).join('');
      const cs = $('colores');
      if (cs) {
        cs.innerHTML = lista.map((x, i) => `<button type="button" data-c="${i}" title="${esc(x.nombre)}" class="w-16 h-16 bg-white rounded-xl border-2 ${x === c ? 'border-brand' : 'border-line hover:border-neutral-400'} overflow-hidden">${x.img ? `<img src="${x.img}" alt="${esc(x.nombre)}" referrerpolicy="no-referrer" class="w-full h-full object-contain">` : `<span class="text-[10px] text-muted px-1">${esc(x.nombre)}</span>`}</button>`).join('');
        $('color-sel').textContent = c.nombre;
      }
      resumen();
      $('consultar').href = consulta();
      const en = carrito.tiene(claveCarrito(p.id, c.nombre)), nb = $('agregar');
      nb.setAttribute('data-cart', claveCarrito(p.id, c.nombre)); nb.dataset.id = p.id; nb.dataset.nombre = p.nombre; nb.dataset.marca = p.marca; nb.dataset.color = c.nombre; nb.dataset.img = c.img || '';
      nb.className = 'flex-1 font-extrabold rounded-full px-6 py-3.5 flex items-center justify-center gap-2 transition-colors border-2 border-brand ' + (en ? 'bg-brand text-white' : 'text-brand hover:bg-brand hover:text-white');
      nb.innerHTML = `<span class="material-symbols-outlined">${en ? 'check' : 'add_shopping_cart'}</span>${en ? 'En el carrito' : 'Agregar al carrito'}`;
    }
    function resumen() { const n = totalQ(); $('total-sel').textContent = n ? n + ' u. seleccionadas' : ''; $('consultar').href = consulta(); }

    $('talles').addEventListener('input', e => {
      const i = e.target.closest('[data-t]'); if (!i) return;
      const max = +i.max; let v = Math.max(0, Math.min(max, parseInt(i.value) || 0));
      if (v) st.qty[i.dataset.t] = v; else delete st.qty[i.dataset.t];
      if (String(v) !== i.value && i.value !== '') i.value = v || '';
      resumen();
    });
    const cs = $('colores');
    if (cs) cs.addEventListener('click', e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      st.color = lista[+b.dataset.c]; st.qty = {}; pintar();
    });
    pintar();

    $('relacionados').innerHTML = skeletons(4); $('relacionados-wrap').classList.remove('hidden');
    const ocultarRel = () => $('relacionados-wrap').classList.add('hidden');
    pagina({ size: 5, marca: p.marca, cats: [p.categoria] }).then(r => {
      const rel = porColor(r.items.filter(x => x.id !== p.id)).slice(0, 4);
      if (!rel.length) return ocultarRel();
      $('relacionados').innerHTML = rel.map(cardApi).join('');
      $('ver-mas').href = 'catalogo.html?marca=' + encodeURIComponent(p.marca);
      $('relacionados-wrap').classList.remove('hidden');
    }).catch(ocultarRel);
  }
})();
