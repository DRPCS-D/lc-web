(function () {
  const PAGE = 12; // productos por página; cada uno sale una vez por color
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const S = {
    q: params.get('q') || '',
    cat: params.get('cat') ? params.get('cat').split(',').filter(c => CATEGORIAS[c]) : [],
    marca: params.get('marca') || '',
    grupo: params.get('grupo') || '',
    pag: Math.max(1, parseInt(params.get('pag')) || 1),
  };
  let pedido = 0, marcas = [];

  const check = (val, label, on) => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" value="${val}" ${on ? 'checked' : ''}> ${label}</label>`;
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;

  function url() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    if (S.cat.length) p.set('cat', S.cat.join(','));
    if (S.marca) p.set('marca', S.marca);
    if (S.grupo) p.set('grupo', S.grupo);
    if (S.pag > 1) p.set('pag', S.pag);
    const s = p.toString();
    history.replaceState(null, '', s ? '?' + s : location.pathname);
  }

  function renderFiltros() {
    $('f-cat').innerHTML = Object.entries(CATEGORIAS).filter(([k]) => k !== 'otros').map(([k, l]) => check(k, l, S.cat.includes(k))).join('');
    $('f-marca').innerHTML = opt('', 'Todas las marcas', !S.marca) + marcas.map(m => opt(m, m, S.marca === m)).join('');
    $('f-grupo').innerHTML = opt('', 'Todos', !S.grupo) + Object.entries(GRUPO_LABEL).map(([k, l]) => opt(k, l, S.grupo === k)).join('');
    $('q').value = S.q;
  }

  function chips() {
    const c = [];
    S.cat.forEach(k => c.push(['cat', k, CATEGORIAS[k]]));
    if (S.marca) c.push(['marca', S.marca, S.marca]);
    if (S.grupo) c.push(['grupo', S.grupo, GRUPO_LABEL[S.grupo] || S.grupo]);
    if (S.q) c.push(['q', S.q, '“' + S.q + '”']);
    $('chips').innerHTML = c.map(([k, v, l]) => `<button type="button" data-chip="${k}" data-v="${esc(v)}" class="flex items-center gap-1 bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 rounded-full px-3 py-1 text-xs font-bold">${esc(l)}<span class="material-symbols-outlined text-[14px]">close</span></button>`).join('');
  }

  function paginacion(total) {
    const nav = $('pag');
    if (total <= 1) { nav.innerHTML = ''; return; }
    const ini = Math.max(1, Math.min(S.pag - 2, total - 4)), fin = Math.min(total, ini + 4);
    const b = (p, l, on, dis) => `<button type="button" data-p="${p}" ${dis ? 'disabled' : ''} class="min-w-[40px] h-10 px-2 rounded-full border ${on ? 'bg-brand text-white border-brand' : 'border-line hover:border-brand'} ${dis ? 'opacity-40' : ''}">${l}</button>`;
    let h = b(S.pag - 1, '‹', false, S.pag === 1);
    if (ini > 1) h += b(1, 1) + (ini > 2 ? '<span class="self-center text-muted">…</span>' : '');
    for (let i = ini; i <= fin; i++) h += b(i, i, i === S.pag);
    if (fin < total) h += (fin < total - 1 ? '<span class="self-center text-muted">…</span>' : '') + b(total, total);
    nav.innerHTML = h + b(S.pag + 1, '›', false, S.pag === total);
  }

  async function cargar(scroll) {
    const n = ++pedido;
    chips(); url();
    $('count').textContent = 'Cargando…';
    $('grid').style.opacity = .5;
    try {
      const r = await pagina({ page: S.pag, size: PAGE, search: S.q, marca: S.marca, grupo: S.grupo, cats: S.cat });
      if (n !== pedido) return;
      if (S.pag > r.total_pages && r.total_pages > 0) { S.pag = r.total_pages; return cargar(scroll); }
      $('count').textContent = r.total + (r.total === 1 ? ' producto encontrado' : ' productos encontrados');
      $('grid').innerHTML = porColor(r.items).map(cardApi).join('');
      $('vacio').classList.toggle('hidden', r.total > 0);
      $('grid').classList.toggle('hidden', r.total === 0);
      paginacion(r.total_pages);
    } catch (e) {
      if (n !== pedido) return;
      $('count').textContent = 'No se pudo cargar el catálogo. Reintentá en unos minutos.';
      $('grid').innerHTML = '';
    }
    $('grid').style.opacity = 1;
    if (scroll) window.scrollTo({ top: 0 });
  }

  const reset = () => { S.pag = 1; cargar(false); };
  const limpiar = () => { S.q = ''; S.cat = []; S.marca = ''; S.grupo = ''; renderFiltros(); reset(); };

  $('f-cat').addEventListener('change', e => {
    const v = e.target.value, i = S.cat.indexOf(v);
    i < 0 ? S.cat.push(v) : S.cat.splice(i, 1); reset();
  });
  $('f-marca').addEventListener('change', e => { S.marca = e.target.value; reset(); });
  $('f-grupo').addEventListener('change', e => { S.grupo = e.target.value; reset(); });
  let t;
  $('q').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { S.q = e.target.value.trim(); reset(); }, 350); });
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    const k = b.dataset.chip, v = b.dataset.v;
    if (k === 'cat') S.cat = S.cat.filter(x => x !== v); else S[k] = '';
    renderFiltros(); reset();
  });
  $('pag').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b || b.disabled) return;
    S.pag = +b.dataset.p; cargar(true);
  });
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
