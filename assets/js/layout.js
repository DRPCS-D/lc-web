// Header, footer y lista de cotización compartidos. Cada página define <div id="site-header" data-active="..."> y <div id="site-footer">.
// Requiere api.js cargado antes.
(function () {
  // Menú de respaldo; si el panel define uno (CONFIG.menu), reemplaza a este.
  const MENU_BASE = [
    { etiqueta: 'Femenino', href: 'catalogo.html?grupo=FEMENINO', hijos: [] },
    { etiqueta: 'Masculino', href: 'catalogo.html?grupo=MASCULINO', hijos: [] },
    { etiqueta: 'Infantil', href: 'catalogo.html?grupo=INFANTIL', hijos: [] },
    { etiqueta: 'Deportes', href: 'catalogo.html?tipo=deportes', hijos: [] },
  ];
  // La opción activa sale de la URL: en el catálogo, la que coincide con el filtro de grupo o categoría.
  const qs = new URLSearchParams(location.search);
  const enCatalogo = /catalogo\.html$/.test(location.pathname);
  const esActivo = href => { if (!enCatalogo) return false; const q = new URLSearchParams(href.split('?')[1]); return [...q].every(([k, v]) => qs.get(k) === v); };

  const h = document.getElementById('site-header');
  if (h) {
    const active = h.dataset.active;
    const CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const navDe = menu => menu.map(it => {
      const cls = `h-full flex items-center gap-1 px-2.5 xl:px-4 whitespace-nowrap text-[13px] font-bold uppercase tracking-wider text-white border-b-[3px] transition-colors hover:bg-white/15 ${esActivo(it.href) ? 'border-white' : 'border-transparent'}`;
      if (!it.hijos.length) return `<a href="${esc(it.href)}" class="${cls}">${esc(it.etiqueta)}</a>`;
      // Panel a todo el ancho de la cabecera: las opciones bajan en 3 columnas y «Ver todo» va al enlace del botón principal.
      return `<div class="h-full group"><a href="${esc(it.href)}" class="${cls} group-hover:border-white" aria-haspopup="true">${esc(it.etiqueta)}${CHEV}</a>
        <div class="hidden [@media(hover:hover)]:group-hover:block group-focus-within:block group-[.abierto]:block absolute inset-x-0 top-full bg-white text-ink border-t-4 border-brand-dark shadow-xl z-50">
          <div class="max-w-7xl mx-auto px-4 pt-5 pb-7">
            <div class="flex items-center justify-between gap-4 px-3 pb-2">
              <p class="text-xs font-bold uppercase tracking-wider text-muted">Categorías</p>
              <a href="${esc(it.href)}" class="flex items-center gap-1.5 text-sm font-bold text-brand hover:underline" aria-label="Ver todo ${esc(it.etiqueta)}">Ver todo <span aria-hidden="true">→</span></a>
            </div>
            <div class="grid grid-flow-col grid-cols-3 gap-x-7" style="grid-template-rows:repeat(${Math.ceil(it.hijos.length / 3)},auto)">
              ${it.hijos.map(h => `<a href="${esc(h.href)}" class="block px-3 py-3 border-b border-line text-[15px] font-semibold hover:bg-soft hover:text-brand ${esActivo(h.href) ? 'text-brand' : ''}">${esc(h.etiqueta)}</a>`).join('')}
            </div>
          </div>
        </div></div>`;
    }).join('');
    // Celular y tablet: mismo diseño que el panel de escritorio (fondo blanco, «Categorías», «Ver todo» y opciones separadas por líneas).
    const navMDe = menu => menu.map((it, i) => {
      const cls = 'font-bold uppercase tracking-wider text-sm text-white';
      if (!it.hijos.length) return `<a href="${esc(it.href)}" class="block px-4 py-4 bg-brand border-b border-white/20 ${cls}">${esc(it.etiqueta)}</a>`;
      return `<div><div class="flex items-center bg-brand border-b border-white/20"><a href="${esc(it.href)}" class="pl-4 py-4 pr-3 ${cls}">${esc(it.etiqueta)}</a><button type="button" data-sub="${i}" aria-expanded="false" aria-label="Ver ${esc(it.etiqueta)}" class="flex-1 self-stretch flex items-center justify-end p-4 text-white">${CHEV}</button></div>
        <div id="sub-m-${i}" class="hidden px-4 pt-3 pb-4">
          <div class="flex items-center justify-between gap-4 pl-3">
            <p class="text-xs font-bold uppercase tracking-wider text-muted">Categorías</p>
            <a href="${esc(it.href)}" class="flex items-center gap-1.5 py-2 px-3 text-sm font-bold text-brand" aria-label="Ver todo ${esc(it.etiqueta)}">Ver todo <span aria-hidden="true">→</span></a>
          </div>
          <div class="grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-7">${it.hijos.map(h => `<a href="${esc(h.href)}" class="block px-3 py-3 border-b border-line text-[15px] font-semibold hover:bg-soft ${esActivo(h.href) ? 'text-brand' : 'text-ink'}">${esc(h.etiqueta)}</a>`).join('')}</div>
        </div></div>`;
    }).join('');
    const pintarMenu = () => {
      const menu = CONFIG.menu || MENU_BASE;
      document.getElementById('nav-p').innerHTML = navDe(menu);
      document.getElementById('nav-m-lista').innerHTML = navMDe(menu);
    };
    h.outerHTML = `<div class="max-md:hidden bg-ink text-white text-[13px]">
        <div class="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <span class="flex items-center gap-2"><span class="material-symbols-outlined text-accent text-[16px]">local_shipping</span>Entregas ágiles para clientes mayoristas</span>
          <span class="hidden sm:flex items-center gap-4"><a class="hover:text-accent" href="${waUrl()}" target="_blank" rel="noopener" data-wa-texto="WhatsApp:">WhatsApp: ${fmtWa(LC.wa)}</a><span class="text-white/40">|</span><span>${LC.ciudad}</span></span>
        </div>
      </div>
      <header class="sticky top-0 z-50 bg-brand shadow-md">
        <div class="relative lg:static max-w-7xl mx-auto px-4 h-[68px] flex items-center justify-between gap-3 sm:gap-4">
          <button id="menu-btn" type="button" aria-label="Abrir menú" aria-expanded="false" class="lg:hidden p-1 -ml-1 text-white flex"><span class="material-symbols-outlined text-[30px]">menu</span></button>
          <a href="index.html" class="shrink-0" aria-label="La Costa SRL - inicio"><img src="assets/img/logo.svg" alt="La Costa" class="h-4 min-[360px]:h-5 min-[400px]:h-6 sm:h-8 lg:h-7 xl:h-8 w-auto logo-white"></a>
          <nav class="hidden lg:flex items-stretch h-[68px] self-stretch" aria-label="Principal" id="nav-p"></nav>
          <div class="ml-auto flex items-center gap-1 md:gap-2">
            <form action="catalogo.html" class="relative hidden md:flex items-center bg-white rounded-full pl-4 pr-1 py-1 gap-2">
              <input name="q" type="search" aria-label="Buscar" class="bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none w-40 lg:w-36 xl:w-56" placeholder="Buscar producto, marca o ref.">
              <button class="bg-brand text-white rounded-full w-8 h-8 flex items-center justify-center" aria-label="Buscar"><span class="material-symbols-outlined text-[18px]">search</span></button>
            </form>
            <button id="busq-abrir" type="button" aria-label="Buscar" aria-expanded="false" class="md:hidden p-1 text-white flex"><span class="material-symbols-outlined text-[28px]">search</span></button>
            <a href="carrito.html" aria-label="Cotizar" class="relative p-1 text-white flex items-center gap-1.5"><span class="material-symbols-outlined text-[28px]">local_shipping</span><span class="hidden md:inline lg:hidden xl:inline font-bold text-sm">Cotizar</span><span data-carrito-n class="hidden absolute -top-0.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-brand text-[11px] font-bold items-center justify-center"></span></a>
          </div>
          <form id="busq-m" action="catalogo.html" class="hidden md:!hidden absolute inset-0 z-10 bg-brand items-center gap-1 px-2">
            <button id="busq-cerrar" type="button" aria-label="Cerrar búsqueda" class="p-1 text-white flex"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
            <div class="flex-1 min-w-0 flex items-center gap-1 bg-white rounded-full px-4 h-11">
              <input name="q" type="search" aria-label="Buscar" enterkeyhint="search" class="flex-1 min-w-0 bg-transparent text-base text-ink placeholder:text-muted focus:outline-none" placeholder="Buscar producto o marca">
            </div>
          </form>
        </div>
        <div id="menu-m" class="hidden lg:hidden bg-white text-ink border-t-4 border-brand-dark pb-4 max-h-[calc(100dvh-68px)] overflow-y-auto">
          <div id="nav-m-lista"></div>
        </div>
      </header>`;
    pintarMenu(); configLista.then(pintarMenu);
    // Solo una sección desplegada a la vez: al abrir una se pliega la que estaba abierta.
    const plegar = (b, abierto) => {
      document.getElementById('sub-m-' + b.dataset.sub).classList.toggle('hidden', !abierto);
      b.parentElement.classList.toggle('!bg-brand-dark', abierto);
      b.setAttribute('aria-expanded', abierto); b.firstElementChild.style.transform = abierto ? 'rotate(180deg)' : '';
    };
    document.getElementById('menu-m').addEventListener('click', e => {
      const b = e.target.closest('[data-sub]'); if (!b) return;
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      e.currentTarget.querySelectorAll('[data-sub]').forEach(x => plegar(x, x === b && abrir));
      // Si la sección de arriba era larga, la recién abierta puede quedar fuera de la vista.
      if (abrir) b.parentElement.scrollIntoView({ block: 'nearest' });
    });
    // Búsqueda en el celular: la lupa tapa la cabecera con la caja.
    const bm = document.getElementById('busq-m'), abrirB = document.getElementById('busq-abrir'), qm = bm.querySelector('input[name="q"]');
    qm.value = qs.get('q') || '';
    const buscador = ver => { bm.classList.toggle('hidden', !ver); bm.classList.toggle('flex', ver); abrirB.setAttribute('aria-expanded', ver); if (ver) qm.focus(); };
    abrirB.addEventListener('click', () => buscador(true));
    document.getElementById('busq-cerrar').addEventListener('click', () => { buscador(false); abrirB.focus(); });
    bm.addEventListener('keydown', e => { if (e.key === 'Escape') buscador(false); });
    // Tablet (con el dedo no hay «hover»): el primer toque en un botón abre su panel y el segundo entra a la sección.
    const nav = document.getElementById('nav-p');
    let conDedo = false;
    const plegarPaneles = salvo => nav.querySelectorAll('.abierto').forEach(g => {
      if (g === salvo) return;
      g.classList.remove('abierto');
      if (g.contains(document.activeElement)) document.activeElement.blur();
    });
    document.addEventListener('pointerdown', e => {
      conDedo = e.pointerType !== 'mouse';
      plegarPaneles(e.target.closest('#nav-p .group'));
    });
    nav.addEventListener('click', e => {
      const a = e.target.closest('[aria-haspopup]'), tocado = conDedo;
      conDedo = false; // con teclado no hay toque previo
      if (!a || !tocado || a.parentElement.classList.contains('abierto')) return;
      e.preventDefault();
      plegarPaneles(a.parentElement);
      a.parentElement.classList.add('abierto');
    });
    window.addEventListener('pageshow', () => plegarPaneles());
    document.querySelectorAll('header form[action="catalogo.html"]').forEach(autocompletar);
    const btn = document.getElementById('menu-btn'), m = document.getElementById('menu-m');
    btn.addEventListener('click', () => {
      const open = m.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', open);
      btn.firstElementChild.textContent = open ? 'close' : 'menu';
      if (!open) pintarMenu(); // al volver a abrir, todo aparece plegado
    });
  }

  // ---------- Autocompletado del buscador ----------
  function autocompletar(form) {
    const input = form.querySelector('input[name="q"]'), caja = document.createElement('div');
    const movil = form.id === 'busq-m';
    caja.className = 'hidden absolute top-full z-50 bg-white text-ink border border-line shadow-xl overflow-y-auto max-h-[70dvh] text-left '
      + (movil ? 'inset-x-0' : 'right-0 mt-2 w-96 rounded-2xl');
    caja.setAttribute('role', 'listbox'); caja.id = (form.id || 'busq-pc') + '-sug';
    input.setAttribute('autocomplete', 'off'); input.setAttribute('aria-controls', caja.id);
    form.appendChild(caja);
    let espera, turno = 0, activo = -1;
    const items = () => [...caja.querySelectorAll('[role=option]')];
    const cerrar = () => { turno++; clearTimeout(espera); caja.classList.add('hidden'); activo = -1; };
    const marcar = i => {
      const l = items(); activo = l.length ? (i + l.length) % l.length : -1;
      l.forEach((e, n) => e.classList.toggle('bg-soft', n === activo));
      if (l[activo]) l[activo].scrollIntoView({ block: 'nearest' });
    };
    const opcion = (href, cuerpo) => `<a role="option" href="${href}" class="flex items-center gap-3 px-4 py-2 hover:bg-soft">${cuerpo}</a>`;
    async function sugerir(texto) {
      const n = ++turno;
      try {
        await configLista;
        const [alternativas, { marcas = [] }] = await Promise.all([alternativasBusqueda(texto), filtrosApi()]);
        // Se prueban solo las formas cercanas a lo escrito; las aproximadas quedan para la página de resultados.
        let productos = [], usado = claveBusqueda(texto);
        for (const a of alternativas.filter(x => x.tipo !== 'parcial').slice(0, 3)) {
          const r = await paginaApi({ size: 24, search: a.texto });
          if (n !== turno) return;
          const vistos = new Set();
          productos = porColor(r.items).filter(p => !vistos.has(p.id) && vistos.add(p.id)).slice(0, 6);
          if (productos.length) { usado = a.texto; break; }
        }
        if (n !== turno) return;
        const deMarca = marcas.filter(m => !marcaOculta(m) && claveBusqueda(m).includes(usado)).slice(0, 3);
        caja.innerHTML = deMarca.map(m => opcion('catalogo.html?marca=' + encodeURIComponent(m), `<span class="text-[11px] font-bold uppercase text-muted w-12 shrink-0">Marca</span><span class="font-bold text-sm uppercase">${esc(nombreMarca(m))}</span>`)).join('')
          + productos.map(p => opcion('producto.html?cod=' + encodeURIComponent(p.id) + (p.colorSel ? '&color=' + encodeURIComponent(p.colorSel.nombre) : ''),
            `${p.imagen ? `<img src="${p.imagen}" alt="" referrerpolicy="no-referrer" class="w-12 h-12 object-contain shrink-0">` : '<span class="w-12 h-12 bg-soft shrink-0"></span>'}<span class="min-w-0"><span class="block font-bold text-sm uppercase truncate">${esc(p.nombre)}</span><span class="block text-xs text-muted truncate">${esc(p.marca)} · ${esc(p.ref)}</span></span>`)).join('')
          + opcion('catalogo.html?q=' + encodeURIComponent(texto), `<span class="text-sm font-bold text-brand">${productos.length || deMarca.length ? 'Ver todos los resultados' : 'Buscar'} «${esc(texto)}»</span>`);
        activo = -1; caja.classList.remove('hidden');
      } catch { cerrar(); }
    }
    input.addEventListener('input', () => {
      clearTimeout(espera); turno++;
      const texto = input.value.trim();
      if (texto.length < 3) return cerrar();
      espera = setTimeout(() => sugerir(texto), 300);
    });
    input.addEventListener('keydown', e => {
      if (caja.classList.contains('hidden')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); marcar(activo + (e.key === 'ArrowDown' ? 1 : activo < 0 ? 0 : -1)); }
      else if (e.key === 'Enter' && activo >= 0) { e.preventDefault(); location.href = items()[activo].href; }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); }
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) cerrar(); });
    form.addEventListener('focusout', e => { if (e.relatedTarget && !form.contains(e.relatedTarget)) cerrar(); });
    form.addEventListener('submit', cerrar);
  }

  const pintarCarrito = () => { const n = carrito.leer().length; document.querySelectorAll('[data-carrito-n]').forEach(b => { b.textContent = n; b.classList.toggle('hidden', !n); b.classList.toggle('flex', !!n); }); };
  pintarCarrito(); window.addEventListener('carrito', pintarCarrito); window.addEventListener('storage', pintarCarrito);

  // ---------- WhatsApp flotante ----------
  const wa = document.createElement('a');
  wa.href = waUrl('Hola, quiero información para comprar por mayor.'); wa.target = '_blank'; wa.rel = 'noopener'; wa.setAttribute('aria-label', 'Escribir por WhatsApp');
  wa.className = 'fixed bottom-4 right-4 z-40 bg-brand hover:bg-brand-dark text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:scale-105 transition-transform';
  wa.innerHTML = '<span class="material-symbols-outlined fill text-[28px]">chat</span>';
  document.body.appendChild(wa);

  // ---------- Footer ----------
  const REDES = [
    ['Facebook', LC.facebook, '<path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/>'],
    ['Instagram', LC.instagram, '<path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.900 4 2.400 7.200 2.300 8.400 2.200 8.800 2.200 12 2.200zM12 0C8.700 0 8.300 0 7.100.1 2.700.3.300 2.700.1 7.100 0 8.300 0 8.700 0 12s0 3.700.1 4.900c.2 4.400 2.600 6.800 7 7C8.300 24 8.700 24 12 24s3.700 0 4.900-.1c4.400-.2 6.800-2.600 7-7 .1-1.200.1-1.600.1-4.900s0-3.700-.1-4.900c-.2-4.400-2.600-6.800-7-7C15.700 0 15.300 0 12 0zm0 5.800a6.200 6.200 0 1 0 0 12.400 6.200 6.200 0 0 0 0-12.400zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.400-11.800a1.400 1.400 0 1 0 0 2.900 1.400 1.400 0 0 0 0-2.900z"/>'],
    ['WhatsApp', waUrl(), '<path d="M17.500 14.400c-.3-.1-1.800-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.200-.2.200-.3.200-.6.100-.3-.1-1.300-.5-2.400-1.500-.9-.8-1.500-1.800-1.700-2.100-.2-.3 0-.5.100-.6l.4-.5c.1-.2.200-.3.300-.5.100-.2 0-.4 0-.5-.1-.1-.7-1.600-.9-2.200-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.100-.8.400-.3.300-1 1-1 2.500s1.100 2.900 1.200 3.100c.1.200 2.100 3.200 5.100 4.500.7.300 1.300.5 1.700.6.700.2 1.400.2 1.900.1.600-.1 1.800-.7 2-1.400.3-.7.3-1.300.2-1.400-.1-.1-.3-.2-.6-.3zM12 21.800c-1.800 0-3.500-.5-5-1.400l-.4-.2-3.700 1 1-3.600-.2-.4A9.800 9.800 0 1 1 12 21.800zM12 0a12 12 0 0 0-10.300 18L0 24l6.200-1.600A12 12 0 1 0 12 0z"/>'],
  ].map(([n, href, d]) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${n}" title="${n}" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white hover:text-brand text-white flex items-center justify-center transition-colors"><svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5" aria-hidden="true">${d}</svg></a>`).join('');
  window.REDES_HTML = REDES;
  const f = document.getElementById('site-footer');
  if (f) {
    f.outerHTML = `<footer id="contacto" class="bg-night text-white/75 pt-14">
      <div class="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-10 pb-10">
        <div class="col-span-2 md:col-span-1 flex flex-col gap-4">
          <img src="assets/img/logo.svg" alt="La Costa SRL" class="h-9 w-auto self-start">
          <p class="text-sm">Distribuidora con más de 27 años de trayectoria en calzados casuales y deportivos. Más de 30 marcas y más de 400 tiendas en todo Paraguay.</p>
          <div class="flex gap-3">${REDES}</div>
        </div>
        <div><h5 class="text-white font-extrabold mb-4">Catálogo</h5>
          <ul class="space-y-2 text-sm">
            <li><a class="hover:text-white" href="catalogo.html?cat=calzado">Calzados</a></li>
            <li><a class="hover:text-white" href="catalogo.html?cat=ropa">Ropa</a></li>
            <li><a class="hover:text-white" href="catalogo.html?cat=accesorio">Accesorios</a></li>
            <li><a class="hover:text-white" href="catalogo.html?tipo=deportes">Deportes</a></li>
            <li><a class="hover:text-white" href="marcas">Marcas</a></li>
            <li><a class="hover:text-white" href="carrito.html">Cotizar</a></li></ul></div>
        <div><h5 class="text-white font-extrabold mb-4">La empresa</h5>
          <ul class="space-y-2 text-sm">
            <li><a class="hover:text-white" href="empresa">Quiénes somos</a></li>
            <li><a class="hover:text-white" href="${waUrl('Hola, quiero abrir una cuenta mayorista.')}" target="_blank" rel="noopener">Abrir cuenta mayorista</a></li>
            <li><a class="hover:text-white" href="${LC.web}/login" target="_blank" rel="noopener">Acceso clientes</a></li></ul></div>
        <div class="col-span-2 md:col-span-1"><h5 class="text-white font-extrabold mb-4">Contacto</h5>
          <ul class="space-y-2 text-sm">
            <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-accent">location_on</span>${LC.ciudad}</li>
            <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-accent">chat</span><a class="hover:text-white" href="${waUrl()}" target="_blank" rel="noopener" data-wa-texto="">${fmtWa(LC.wa)}</a></li>
            <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-accent">call</span><a class="hover:text-white" href="tel:${LC.telefono.replace(/[^\d+]/g, '')}" data-tel>${LC.telefono}</a></li>
            <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-accent">mail</span><a class="hover:text-white" href="mailto:${LC.email}">${LC.email}</a></li></ul></div>
      </div>
      <div class="py-5 text-center text-xs text-white/50">© ${new Date().getFullYear()} La Costa S.R.L. Todos los derechos reservados. · <a class="hover:text-white underline" href="terminos">Términos y privacidad</a></div>
    </footer>`;
  }

  // La fuente de títulos (Agressive) no tiene tildes ni Ñ: se quitan solo en los títulos.
  const SIN = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡]/g, '');
  const limpiar = root => [...(root.matches && root.matches('h1, h2, .font-titulo') ? [root] : []), ...(root.querySelectorAll ? root.querySelectorAll('h1, h2, .font-titulo') : [])].forEach(el => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const v = SIN(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  });
  limpiar(document);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && limpiar(n)))).observe(document.body, { childList: true, subtree: true });
})();
