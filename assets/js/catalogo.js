configLista.then(function () {
  const MIN = 24; // tarjetas mínimas que se agregan en cada carga
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const S = {
    q: params.get('q') || '',
    cat: params.get('cat') ? [...new Set(params.get('cat').split(',').map(c => c === 'bolso' ? 'accesorio' : c).filter(c => CATEGORIAS[c] && !CAT_OCULTAS.includes(c)))] : [],
    tipos: [...new Set(((params.get('tipo') || '') + (/(^|,)deporte(,|$)/.test(params.get('cat') || '') ? ',deportes' : '')).split(',').filter(t => TIPOS[t]))],
    marca: params.get('marca') || '',
    grupos: gruposDe(params.get('grupo')),
    orden: ['nuevos', 'precio_asc', 'precio_desc'].includes(params.get('orden')) ? params.get('orden') : 'vendidos',
  };
  // Sin precios tampoco se puede ordenar por precio.
  if (CONFIG.ocultarPrecios) {
    $('orden').querySelectorAll('option[value^="precio_"]').forEach(o => o.remove());
    if (/^precio_/.test(S.orden)) S.orden = 'vendidos';
  }
  let pedido = 0, marcas = [], cur = null, mostradas = 0, reserva = [], hallazgo = 'igual';
  // Tarjetas por fila según el ancho (2, 3 o 4): se muestran solo filas completas.
  const columnas = () => Math.max(1, getComputedStyle($('grid')).gridTemplateColumns.split(' ').filter(Boolean).length);
  // Trae de más y deja en reserva lo que no completa la fila; esas tarjetas salen en el siguiente «Ver más».
  // Al llegar al final del catálogo se muestra todo lo que quede.
  async function siguienteTramo() {
    const cols = columnas();
    while (!cur.fin && reserva.length < MIN + cols) reserva.push(...await cur.siguiente(MIN));
    const total = mostradas + reserva.length;
    const tomar = cur.fin ? reserva.length : reserva.length - (total % cols);
    return reserva.splice(0, tomar);
  }

  const nuevoCursor = search => { cur = crearCursor({ search, marca: S.marca, grupos: S.grupos, cats: S.cat, tipos: S.tipos, orden: S.orden }); reserva = []; };
  const aviso = html => { $('estado').innerHTML = html; };

  // Primer tramo de un listado. Con texto buscado se prueban sus alternativas hasta que una traiga productos.
  async function primerTramo(n) {
    hallazgo = 'igual';
    if (!S.q) { nuevoCursor(''); return { tarjetas: await siguienteTramo(), texto: '' }; }
    for (const a of await alternativasBusqueda(S.q)) {
      if (n !== pedido) break;
      nuevoCursor(a.texto);
      const tarjetas = await siguienteTramo();
      if (tarjetas.length) { hallazgo = a.tipo; return { tarjetas, texto: a.texto }; }
    }
    // Ni parecido: sin otros filtros puestos, se muestra lo más vendido para no dejar la página vacía.
    if (n === pedido && !S.cat.length && !S.tipos.length && !S.marca && !S.grupos.length) {
      hallazgo = 'nada'; nuevoCursor('');
      return { tarjetas: await siguienteTramo(), texto: '' };
    }
    hallazgo = 'vacio';
    return { tarjetas: [], texto: '' };
  }
  function explicar(texto) {
    const q = `<b class="text-ink">«${esc(S.q)}»</b>`;
    if (hallazgo === 'corregido') aviso(`No encontramos ${q}. Te mostramos resultados de <b class="text-ink">«${esc(texto)}»</b>.`);
    else if (hallazgo === 'parcial') aviso(`No encontramos ${q}. Te mostramos productos parecidos: <b class="text-ink">«${esc(texto)}»</b>.`);
    else if (hallazgo === 'nada') aviso(`No encontramos ${q}. Mirá lo más vendido o <a class="text-brand font-bold underline" href="${waUrl('Hola, busco: ' + S.q)}" target="_blank" rel="noopener">consultanos por WhatsApp</a>.`);
    else aviso('');
  }

  const check = (val, label, on) => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" value="${val}" ${on ? 'checked' : ''}> ${label}</label>`;
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;

  function url() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    if (S.cat.length) p.set('cat', S.cat.join(','));
    if (S.tipos.length) p.set('tipo', S.tipos.join(','));
    if (S.marca) p.set('marca', S.marca);
    if (S.grupos.length) p.set('grupo', S.grupos.join(','));
    if (S.orden !== 'vendidos') p.set('orden', S.orden);
    const s = p.toString();
    history.replaceState(null, '', s ? '?' + s : location.pathname);
  }

  function renderFiltros() {
    $('f-cat').innerHTML = Object.entries(CATEGORIAS).filter(([k]) => !CAT_OCULTAS.includes(k)).map(([k, l]) => check(k, l, S.cat.includes(k))).join('');
    $('f-tipo').innerHTML = Object.entries(TIPOS).filter(([k, t]) => t.enFiltro !== false || S.tipos.includes(k)).map(([k, t]) => check(k, t.label, S.tipos.includes(k))).join('');
    $('f-marca').innerHTML = opt('', 'Todas las marcas', !S.marca) + marcas.map(m => opt(m, m, S.marca === m)).join('');
    $('f-grupo').innerHTML = Object.entries(GRUPO_LABEL).map(([k, l]) => check(k, l, S.grupos.includes(k))).join('');
  }

  function chips() {
    const c = [];
    S.cat.forEach(k => c.push(['cat', k, CATEGORIAS[k]]));
    S.tipos.forEach(k => c.push(['tipo', k, TIPOS[k].label]));
    if (S.marca) c.push(['marca', S.marca, S.marca]);
    S.grupos.forEach(g => c.push(['grupo', g, GRUPO_LABEL[g] || g]));
    if (S.q) c.push(['q', S.q, '“' + S.q + '”']);
    $('chips').innerHTML = c.map(([k, v, l]) => `<button type="button" data-chip="${k}" data-v="${esc(v)}" class="flex items-center gap-1 bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 rounded-full px-3 py-1 text-xs font-bold">${esc(l)}<span class="material-symbols-outlined text-[14px]">close</span></button>`).join('');
  }

  function pie() {
    const nav = $('pag');
    nav.innerHTML = cur && (!cur.fin || reserva.length) ?'<button type="button" id="mas" class="bg-brand text-white font-bold rounded-full px-8 py-3 hover:bg-brand-dark transition-colors">Ver más productos</button>' : '';
  }

  // Filtro nuevo: arranca un cursor nuevo y trae el primer tramo. Con `mas` agrega el siguiente tramo debajo.
  async function cargar(mas) {
    const n = ++pedido;
    chips(); url();
    if (!mas) { mostradas = 0; aviso(''); $('pag').innerHTML = ''; $('vacio').classList.add('hidden'); $('grid').classList.remove('hidden'); $('grid').innerHTML = skeletons(12); }
    else { const b = $('mas'); if (b) b.remove(); $('grid').insertAdjacentHTML('beforeend', skeletons(8)); }
    try {
      const primero = mas ? null : await primerTramo(n);
      const tarjetas = mas ? await siguienteTramo() : primero.tarjetas;
      if (n !== pedido) return;
      mostradas += tarjetas.length;
      const html = tarjetas.map(cardApi).join('');
      if (mas) { $('grid').querySelectorAll('.sk-card').forEach(e => e.remove()); $('grid').insertAdjacentHTML('beforeend', html); } else $('grid').innerHTML = html;
      if (!mas) { explicar(primero.texto); registrar(); }
      $('vacio').classList.toggle('hidden', mostradas > 0);
      $('grid').classList.toggle('hidden', mostradas === 0);
      pie();
    } catch (e) {
      if (n !== pedido) return;
      if (!mas) { $('estado').textContent = 'No se pudo cargar el catálogo. Reintentá en unos minutos.'; $('grid').innerHTML = ''; }
      else { $('grid').querySelectorAll('.sk-card').forEach(e => e.remove()); $('pag').innerHTML = '<button type="button" id="mas" class="bg-brand text-white font-bold rounded-full px-8 py-3 hover:bg-brand-dark transition-colors">Reintentar</button>'; }
    }
  }

  // Estadísticas: cada vez que arranca un listado nuevo se anotan la búsqueda (con cuántos resultados dio) y los filtros activos.
  function registrar() {
    if (!window.lcTrack) return;
    if (S.q) lcTrack('busqueda', { termino: S.q, resultados: ['igual', 'corregido'].includes(hallazgo) ? mostradas : 0 });
    S.cat.forEach(v => lcTrack('filtro', { dim: 'categoría', valor: CATEGORIAS[v] || v }));
    S.tipos.forEach(v => lcTrack('filtro', { dim: 'tipo', valor: (TIPOS[v] && TIPOS[v].label) || v }));
    S.grupos.forEach(v => lcTrack('filtro', { dim: 'grupo', valor: GRUPO_LABEL[v] || v }));
    if (S.marca) lcTrack('filtro', { dim: 'marca', valor: S.marca });
    if (S.orden !== 'vendidos') lcTrack('filtro', { dim: 'orden', valor: S.orden });
  }
  const reset = () => { cargar(false); };
  const limpiar = () => { S.q = ''; S.cat = []; S.tipos = []; S.marca = ''; S.grupos = []; renderFiltros(); reset(); };

  $('f-cat').addEventListener('change', e => {
    const v = e.target.value, i = S.cat.indexOf(v);
    i < 0 ? S.cat.push(v) : S.cat.splice(i, 1); reset();
  });
  $('orden').value = S.orden;
  $('orden').addEventListener('change', e => { S.orden = e.target.value; reset(); });
  $('f-tipo').addEventListener('change', e => {
    const v = e.target.value, i = S.tipos.indexOf(v);
    i < 0 ? S.tipos.push(v) : S.tipos.splice(i, 1); reset();
  });
  $('f-marca').addEventListener('change', e => { S.marca = e.target.value; reset(); });
  $('f-grupo').addEventListener('change', e => {
    const v = e.target.value, i = S.grupos.indexOf(v);
    i < 0 ? S.grupos.push(v) : S.grupos.splice(i, 1); reset();
  });
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    const k = b.dataset.chip, v = b.dataset.v;
    if (k === 'cat') S.cat = S.cat.filter(x => x !== v); else if (k === 'tipo') S.tipos = S.tipos.filter(x => x !== v); else if (k === 'grupo') S.grupos = S.grupos.filter(x => x !== v); else S[k] = '';
    renderFiltros(); reset();
  });
  $('pag').addEventListener('click', e => { if (e.target.closest('#mas')) cargar(true); });
  $('limpiar').addEventListener('click', limpiar);
  $('limpiar2').addEventListener('click', limpiar);
  $('wa-lista').href = waUrl('Hola, quiero la lista de precios mayorista.');

  const side = $('filtros'), ov = $('overlay');
  const abrir = o => { side.classList.toggle('hidden', !o); ov.classList.toggle('hidden', !o); };
  $('open-filtros').addEventListener('click', () => abrir(true));
  $('close-filtros').addEventListener('click', () => abrir(false));
  ov.addEventListener('click', () => abrir(false));

  renderFiltros();
  filtrosApi().then(f => { marcas = (f.marcas || []).filter(m => !/MUESTRA/i.test(m) && !marcaOculta(m)); renderFiltros(); }).catch(() => {});
  cargar(false);
});
