(function () {
  const MIN = 24; // tarjetas mínimas que se agregan en cada carga
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const S = {
    q: params.get('q') || '',
    cat: params.get('cat') ? params.get('cat').split(',').filter(c => CATEGORIAS[c]) : [],
    marca: params.get('marca') || '',
    grupos: gruposDe(params.get('grupo')),
    orden: ['nuevos', 'precio_asc', 'precio_desc'].includes(params.get('orden')) ? params.get('orden') : 'vendidos',
  };
  let pedido = 0, marcas = [], cur = null, mostradas = 0;

  const check = (val, label, on) => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" value="${val}" ${on ? 'checked' : ''}> ${label}</label>`;
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;

  function url() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    if (S.cat.length) p.set('cat', S.cat.join(','));
    if (S.marca) p.set('marca', S.marca);
    if (S.grupos.length) p.set('grupo', S.grupos.join(','));
    if (S.orden !== 'vendidos') p.set('orden', S.orden);
    const s = p.toString();
    history.replaceState(null, '', s ? '?' + s : location.pathname);
  }

  function renderFiltros() {
    $('f-cat').innerHTML = Object.entries(CATEGORIAS).filter(([k]) => k !== 'otros').map(([k, l]) => check(k, l, S.cat.includes(k))).join('');
    $('f-marca').innerHTML = opt('', 'Todas las marcas', !S.marca) + marcas.map(m => opt(m, m, S.marca === m)).join('');
    $('f-grupo').innerHTML = Object.entries(GRUPO_LABEL).map(([k, l]) => check(k, l, S.grupos.includes(k))).join('');
  }

  function chips() {
    const c = [];
    S.cat.forEach(k => c.push(['cat', k, CATEGORIAS[k]]));
    if (S.marca) c.push(['marca', S.marca, S.marca]);
    S.grupos.forEach(g => c.push(['grupo', g, GRUPO_LABEL[g] || g]));
    if (S.q) c.push(['q', S.q, '“' + S.q + '”']);
    $('chips').innerHTML = c.map(([k, v, l]) => `<button type="button" data-chip="${k}" data-v="${esc(v)}" class="flex items-center gap-1 bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 rounded-full px-3 py-1 text-xs font-bold">${esc(l)}<span class="material-symbols-outlined text-[14px]">close</span></button>`).join('');
  }

  function pie() {
    const nav = $('pag');
    nav.innerHTML = cur && !cur.fin ? '<button type="button" id="mas" class="bg-brand text-white font-bold rounded-full px-8 py-3 hover:bg-brand-dark transition-colors">Ver más productos</button>' : '';
  }

  // Filtro nuevo: arranca un cursor nuevo y trae el primer tramo. Con `mas` agrega el siguiente tramo debajo.
  async function cargar(mas) {
    const n = ++pedido;
    chips(); url();
    if (!mas) { cur = crearCursor({ search: S.q, marca: S.marca, grupos: S.grupos, cats: S.cat, orden: S.orden }); mostradas = 0; $('estado').textContent = ''; $('pag').innerHTML = ''; $('vacio').classList.add('hidden'); $('grid').classList.remove('hidden'); $('grid').innerHTML = skeletons(12); }
    else { const b = $('mas'); if (b) b.remove(); $('grid').insertAdjacentHTML('beforeend', skeletons(8)); }
    try {
      const tarjetas = await cur.siguiente(MIN);
      if (n !== pedido) return;
      mostradas += tarjetas.length;
      const html = tarjetas.map(cardApi).join('');
      if (mas) { $('grid').querySelectorAll('.sk-card').forEach(e => e.remove()); $('grid').insertAdjacentHTML('beforeend', html); } else $('grid').innerHTML = html;
      $('estado').textContent = '';
      $('vacio').classList.toggle('hidden', mostradas > 0);
      $('grid').classList.toggle('hidden', mostradas === 0);
      pie();
    } catch (e) {
      if (n !== pedido) return;
      if (!mas) { $('estado').textContent = 'No se pudo cargar el catálogo. Reintentá en unos minutos.'; $('grid').innerHTML = ''; }
      else { $('grid').querySelectorAll('.sk-card').forEach(e => e.remove()); $('pag').innerHTML = '<button type="button" id="mas" class="bg-brand text-white font-bold rounded-full px-8 py-3 hover:bg-brand-dark transition-colors">Reintentar</button>'; }
    }
  }

  const reset = () => { cargar(false); };
  const limpiar = () => { S.q = ''; S.cat = []; S.marca = ''; S.grupos = []; renderFiltros(); reset(); };

  $('f-cat').addEventListener('change', e => {
    const v = e.target.value, i = S.cat.indexOf(v);
    i < 0 ? S.cat.push(v) : S.cat.splice(i, 1); reset();
  });
  $('orden').value = S.orden;
  $('orden').addEventListener('change', e => { S.orden = e.target.value; reset(); });
  $('f-marca').addEventListener('change', e => { S.marca = e.target.value; reset(); });
  $('f-grupo').addEventListener('change', e => {
    const v = e.target.value, i = S.grupos.indexOf(v);
    i < 0 ? S.grupos.push(v) : S.grupos.splice(i, 1); reset();
  });
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    const k = b.dataset.chip, v = b.dataset.v;
    if (k === 'cat') S.cat = S.cat.filter(x => x !== v); else if (k === 'grupo') S.grupos = S.grupos.filter(x => x !== v); else S[k] = '';
    renderFiltros(); reset();
  });
  $('pag').addEventListener('click', e => { if (e.target.closest('#mas')) cargar(true); });
  $('limpiar').addEventListener('click', limpiar);
  $('limpiar2').addEventListener('click', limpiar);
  $('wa-lista').href = waUrl('Hola La Costa, quiero la lista de precios mayorista.');

  const side = $('filtros'), ov = $('overlay');
  const abrir = o => { side.classList.toggle('hidden', !o); ov.classList.toggle('hidden', !o); };
  $('open-filtros').addEventListener('click', () => abrir(true));
  $('close-filtros').addEventListener('click', () => abrir(false));
  ov.addEventListener('click', () => abrir(false));

  renderFiltros();
  filtrosApi().then(f => { marcas = (f.marcas || []).filter(m => !/MUESTRA/i.test(m)); renderFiltros(); }).catch(() => {});
  cargar(false);
})();
