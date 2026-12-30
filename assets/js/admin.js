// Panel /admin — ingreso con segundo factor, edición de las reglas del catálogo e historial con restauración.
// Usa la clave publishable de Supabase (pública): lo que se puede leer o escribir lo decide RLS en la base (es_admin = en `admins` + aal2).
(function () {
  const SB_URL = 'https://gfpjwvnblglbgiszcwzn.supabase.co';
  const SB_KEY = 'sb_publishable_0LIc_7obEVolt_6lvpVLiw_deAt05Vq';
  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  const $ = id => document.getElementById(id);
  const num = n => Number(n).toLocaleString('es-PY');
  const msg = e => (e && e.message) || 'Ocurrió un error. Probá de nuevo.';

  // ---- Iconos (trazo, estilo lucide) ----
  const ico = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    sol: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    luna: ico('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>'),
    salir: ico('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    menu: ico('<rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/>'),
    marcas: ico('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'),
    hamburguesa: ico('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    resumen: ico('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'),
    subgrupos: ico('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>'),
    tipos: ico('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>'),
    reglas: ico('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
    portada: ico('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
    contacto: ico('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.4-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
    analytics: ico('<path d="M3 3v18h18"/><path d="M7 15v3M12 9v9M17 5v13"/>'),
    historial: ico('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>'),
    recargar: ico('<path d="M21 12a9 9 0 0 0-15-6.7L3 8M3 3v5h5M3 12a9 9 0 0 0 15 6.7L21 16M21 21v-5h-5"/>'),
  };
  $('salir').innerHTML = ICO.salir; $('recargar').innerHTML = ICO.recargar; $('menu-btn').innerHTML = ICO.hamburguesa;

  // ---- Tema claro / oscuro ----
  function pintarTema() {
    const osc = document.documentElement.classList.contains('dark');
    document.querySelectorAll('.tema').forEach(b => { b.innerHTML = osc ? ICO.sol : ICO.luna; b.title = osc ? 'Tema claro' : 'Tema oscuro'; });
  }
  document.querySelectorAll('.tema').forEach(b => b.addEventListener('click', () => {
    const osc = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('lc-admin-tema', osc ? 'oscuro' : 'claro'); } catch {}
    pintarTema();
  }));
  pintarTema();

  // ---- Vistas ----
  function ver(id) {
    const acceso = id !== 'v-app';
    $('v-acceso').classList.toggle('hidden', !acceso);
    $('v-app').classList.toggle('hidden', acceso);
    if (acceso) ['v-login', 'v-mfa-alta', 'v-mfa'].forEach(v => $(v).classList.toggle('hidden', v !== id));
    $('volver-login').classList.toggle('hidden', !(id === 'v-mfa' || id === 'v-mfa-alta'));
  }
  function aviso(txt, tipo) {
    for (const id of ['aviso', 'aviso-login']) {
      const a = $(id); a.textContent = txt || ''; a.className = 'aviso' + (tipo === 'error' ? ' error' : '') + (txt ? '' : ' hidden');
    }
  }

  // ---- Ingreso ----
  async function entrar() {
    aviso('');
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return ver('v-login');
    $('sesion-email').textContent = session.user.email;
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.currentLevel === 'aal2') return abrirPanel();
    const { data: f } = await sb.auth.mfa.listFactors();
    const verificado = ((f && f.totp) || []).find(x => x.status === 'verified');
    if (verificado) { $('v-mfa').dataset.factor = verificado.id; ver('v-mfa'); $('codigo').focus(); return; }
    // Sin segundo factor: se obliga a activarlo. Antes se descartan intentos a medias.
    for (const x of ((f && f.all) || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'La Costa panel' });
    if (error) { ver('v-login'); return aviso(msg(error), 'error'); }
    $('v-mfa-alta').dataset.factor = data.id;
    const img = new Image();
    img.alt = 'Código QR para la app de autenticación';
    img.src = data.totp.qr_code;
    $('qr').replaceChildren(img);
    $('secreto').textContent = data.totp.secret;
    ver('v-mfa-alta'); $('codigo-alta').focus();
  }

  async function verificar(factorId, codigo) {
    const ch = await sb.auth.mfa.challenge({ factorId });
    if (ch.error) throw ch.error;
    const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code: codigo.trim() });
    if (v.error) throw v.error;
  }

  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('clave').value });
    if (error) return aviso('Correo o clave incorrectos.', 'error');
    $('clave').value = ''; entrar();
  });
  $('f-mfa-alta').addEventListener('submit', async e => {
    e.preventDefault();
    try { await verificar($('v-mfa-alta').dataset.factor, $('codigo-alta').value); $('codigo-alta').value = ''; entrar(); }
    catch (err) { aviso('Código incorrecto. Revisá la hora de tu teléfono y probá de nuevo.', 'error'); }
  });
  $('f-mfa').addEventListener('submit', async e => {
    e.preventDefault();
    try { await verificar($('v-mfa').dataset.factor, $('codigo').value); $('codigo').value = ''; entrar(); }
    catch (err) { aviso('Código incorrecto.', 'error'); }
  });
  $('volver-login').addEventListener('click', async e => { e.preventDefault(); await sb.auth.signOut(); aviso(''); ver('v-login'); });
  $('salir').addEventListener('click', async () => { await sb.auth.signOut(); D = null; aviso(''); ver('v-login'); });
  $('recargar').addEventListener('click', () => abrirPanel());

  // ---- Panel: secciones ----
  const SECCIONES = [['resumen', 'Resumen'], ['subgrupos', 'Subgrupos'], ['tipos', 'Tipos y categorías'], ['reglas', 'Reglas'], ['marcas', 'Marcas'], ['portada', 'Portada'], ['menu', 'Menú'], ['contacto', 'Contacto'], ['analytics', 'Analytics'], ['historial', 'Historial']];
  let D = null;
  const actual = () => { const h = location.hash.slice(1); return SECCIONES.some(s => s[0] === h) ? h : 'resumen'; };
  function pintarNav() {
    const grupos = { subgrupos: 'Catálogo', portada: 'Web', analytics: 'Estadísticas', historial: 'Sistema' };
    $('nav').innerHTML = SECCIONES.map(([k, t]) => `${grupos[k] ? `<p class="nav-grupo">${grupos[k]}</p>` : ''}<a href="#${k}" class="${k === actual() ? 'on' : ''}" ${k === actual() ? 'aria-current="page"' : ''}>${ICO[k]}<span>${t}</span></a>`).join('');
  }
  // Menú en el celular: se abre con el botón y se cierra al elegir una sección, al tocar fuera o con Esc.
  const menu = abrir => $('v-app').classList.toggle('menu-abierto', abrir);
  $('menu-btn').addEventListener('click', () => menu(true));
  $('scrim').addEventListener('click', () => menu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  async function refrescarHist() { const r = await sb.from('auditoria').select('*').order('id', { ascending: false }).limit(100); if (!r.error) D.hist = r.data || []; }
  window.addEventListener('hashchange', async () => { menu(false); if (!D) return; if (actual() === 'historial') await refrescarHist(); dibujar(); window.scrollTo(0, 0); });

  async function abrirPanel() {
    ver('v-app'); aviso('');
    pintarNav();
    $('contenido').innerHTML = '<div class="grid g3"><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div></div>';
    $('recargar').firstElementChild.classList.add('giro');
    // Si no figura en `admins` (o no hay segundo factor), la base no devuelve filas.
    const { data: yo, error } = await sb.from('admins').select('email');
    if (error || !yo || !yo.length) { $('contenido').innerHTML = ''; ver('v-login'); await sb.auth.signOut(); aviso('Esta cuenta no tiene permiso para usar el panel.', 'error'); $('recargar').firstElementChild.classList.remove('giro'); return; }
    try { localStorage.setItem('lc_interno', '1'); } catch {} // quien entra al panel no cuenta como visitante en Analytics
    try { D = await cargarDatos(); if (actual() === 'historial') await refrescarHist(); dibujar(); }
    catch (e) { $('contenido').innerHTML = ''; aviso('No se pudo cargar el panel: ' + msg(e), 'error'); }
    $('recargar').firstElementChild.classList.remove('giro');
  }

  async function cargarDatos() {
    const t = n => sb.from(n).select('*').then(r => { if (r.error) throw r.error; return r.data; });
    const [categorias, subgrupos, tipos, tipoSub, tipoMarcas, stockMin, config, banners, marcas, grilla, marcasInfo, menu, hist] = await Promise.all([
      t('categorias'), t('subgrupos'), t('tipos'), t('tipo_subgrupos'), t('tipo_marcas'), t('stock_minimo'), t('config'), t('banners'), t('marcas_cinta'), t('marcas_grilla'), t('marcas'), t('menu_items'),
      sb.from('auditoria').select('*').order('id', { ascending: false }).limit(100).then(r => r.data || []),
    ]);
    let api = [], marcasApi = []; try { const f = await filtrosApi(); api = f.subgrupos || []; marcasApi = f.marcas || []; } catch {}
    return { categorias, subgrupos, tipos, tipoSub, tipoMarcas, stockMin, config, banners, marcas, grilla, marcasInfo, menu, hist, api, marcasApi };
  }

  // ---- Piezas de dibujo ----
  const seccion = (titulo, cuerpo, nota) => `<section><div class="sec-head"><h2>${titulo}</h2>${nota ? `<p>${nota}</p>` : ''}</div>${cuerpo}</section>`;
  const insignia = (txt, tono) => `<span class="badge ${tono || 'ok'}">${esc(txt)}</span>`;
  const tabla = (cols, filas, vacio) => filas.length
    ? `<div class="tabla"><table><thead><tr>${cols.map(c => `<th class="${c.d ? 'r' : ''}">${esc(c.t ?? c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((v, i) => `<td class="${cols[i].d ? 'r' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="vacio">${vacio || 'Sin datos.'}</p>`;
  const cabecera = (kicker, titulo, texto) => `<div class="page-head"><div><h1>${titulo}</h1><p>${texto}</p></div></div>`;
  const grisSi = (txt) => `<span class="muted">${txt}</span>`;

  function dibujar() {
    pintarNav();
    const vistas = { resumen: vResumen, subgrupos: vSubgrupos, tipos: vTipos, reglas: vReglas, marcas: vMarcas, portada: vPortada, contacto: vContacto, menu: vMenu, analytics: vAnalytics, historial: vHistorial };
    $('contenido').innerHTML = vistas[actual()](D);
    if (actual() === 'resumen') $('auditar').addEventListener('click', () => auditar(D));
    if (actual() === 'subgrupos') filtrarSubgrupos();
    if (actual() === 'marcas') filtrarMarcas();
    if (actual() === 'analytics') iniciarAnalytics();
  }

  const mapas = d => ({
    cfg: Object.fromEntries(d.config.map(c => [c.clave, c.valor])),
    catEt: Object.fromEntries(d.categorias.map(c => [c.clave, c.etiqueta])),
    minStock: Object.fromEntries(d.stockMin.map(s => [s.clave, s.minimo])),
  });

  // ---- Vistas ----
  function vResumen(d) {
    const { cfg, catEt } = mapas(d);
    const nombresBase = new Set(d.subgrupos.map(s => s.nombre.trim().toUpperCase()));
    const sinAsignar = d.api.filter(s => !nombresBase.has(s.trim().toUpperCase()));
    const reglas = [
      ['Stock mínimo por color', [...d.stockMin].sort((a, b) => (a.clave === '*') - (b.clave === '*')).map(s => `${s.clave === '*' ? 'Resto' : esc(catEt[s.clave] || s.clave)}: <b>${s.minimo}</b>`).join(' · '), 'Un color con menos unidades en total no se muestra.'],
      ['Precios en la web', cfg.ocultar_precios === true ? '<b>Ocultos</b>' : 'Se muestran', 'Catálogo y ficha del producto.'],
      ['Temporadas ocultas', TEMPORADAS.filter(t => ReglasFecha.temporadasOcultas(cfg).includes(t[0])).map(t => `<b>${t[1]}</b>`).join(' · ') || 'Ninguna', (cfg.temporadas_auto || {}).auto === false ? 'Elegidas a mano.' : 'Automático según la estación.'],
      ['Antigüedad', ReglasFecha.compraDesde(cfg) ? `Compras desde <b>${fechaLarga(ReglasFecha.compraDesde(cfg))}</b>` : 'Sin límite', 'Según la última fecha de compra.'],
      ['Colores sin foto', cfg.ocultar_sin_foto === false ? 'Se muestran' : '<b>Se ocultan</b>', 'Cada tarjeta es un color con foto.'],
      ['Nuevos ingresos', cfg.nuevos ? `<b>${cfg.nuevos.total}</b> tarjetas, máx. <b>${cfg.nuevos.por_marca}</b> por marca, de los últimos <b>${cfg.nuevos.pool}</b> productos` : '—', 'Los de compra más reciente.'],
    ];
    return `<div class="stack">
      ${cabecera('', 'Resumen', 'Lo que filtra y agrupa la web hoy. Para cambiarlo, usá las demás pestañas.')}
      ${sinAsignar.length ? `<div class="alerta"><b>${sinAsignar.length}</b> subgrupo(s) de la API no están en la tabla. La web los clasifica con las reglas de respaldo: ${sinAsignar.map(s => `<b>${esc(s)}</b>`).join(', ')}.</div>` : ''}
      ${seccion('Reglas de visibilidad', `<div class="grid g3">${reglas.map(([t, v, n]) => `<div class="card card-p regla"><p class="muted" style="font-size:12px;font-weight:500">${t}</p><p class="v">${v}</p><p class="n">${n}</p></div>`).join('')}</div>`)}
      ${seccion('Auditoría del catálogo', `<div class="card card-p"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button id="auditar" type="button" class="btn btn-primary">Auditar catálogo</button><span id="auditar-estado" class="muted"></span></div><div id="auditoria-res"></div></div>`, 'Recorre todos los productos de la API y cuenta qué reglas los ocultan. Tarda unos segundos.')}
    </div>`;
  }

  // ---- Edición ----
  const CLAVE_D = { subgrupos: 'subgrupos', categorias: 'categorias', tipos: 'tipos', banners: 'banners', marcas_cinta: 'marcas', marcas_grilla: 'grilla', marcas: 'marcasInfo', menu_items: 'menu', stock_minimo: 'stockMin', config: 'config', tipo_subgrupos: 'tipoSub', tipo_marcas: 'tipoMarcas' };
  const PK = { subgrupos: ['nombre'], tipos: ['clave'], categorias: ['clave'], stock_minimo: ['clave'], config: ['clave'], marcas_cinta: ['marca'], marcas_grilla: ['marca'], marcas: ['marca'], menu_items: ['id'], banners: ['id'], tipo_subgrupos: ['tipo', 'subgrupo'], tipo_marcas: ['tipo', 'marca'] };
  const NOMBRE_T = { subgrupos: 'Subgrupo', tipos: 'Tipo', categorias: 'Categoría', stock_minimo: 'Stock mínimo', config: 'Regla', marcas_cinta: 'Marca (cinta)', marcas_grilla: 'Marca (Nuestras marcas)', marcas: 'Marca (datos)', menu_items: 'Menú', banners: 'Banner', tipo_subgrupos: 'Tipo ↔ subgrupo', tipo_marcas: 'Tipo ↔ marca', admins: 'Administrador' };
  const LISTAS = { marcas_cinta: { dato: 'marcas', de: 'la cinta' }, marcas_grilla: { dato: 'grilla', de: '«Nuestras marcas»' }, banners: { dato: 'banners', clave: 'id' } };
  const pkDe = (t, fila) => Object.fromEntries(PK[t].map(k => [k, fila[k]]));
  const mismo = (fila, pk) => Object.keys(pk).every(k => fila[k] === pk[k]);
  const quien = () => $('sesion-email').textContent;
  let tostada;
  function toast(txt, error) {
    const t = $('toast'); t.textContent = txt; t.className = 'toast ' + (error ? 'error' : 'ok');
    clearTimeout(tostada); tostada = setTimeout(() => t.classList.add('hidden'), error ? 6000 : 2200);
  }
  // Escritura con comprobación: RLS no da error si no deja tocar filas, solo devuelve cero.
  async function escribir(t, op, valores, pk) {
    let q = sb.from(t);
    if (op === 'insert') q = q.insert(valores);
    else if (op === 'upsert') q = q.upsert(valores);
    else if (op === 'update') { q = q.update(valores); Object.entries(pk).forEach(([k, v]) => { q = q.eq(k, v); }); }
    else { q = q.delete(); Object.entries(pk).forEach(([k, v]) => { q = q.eq(k, v); }); }
    const r = await q.select();
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) throw new Error('La base no aceptó el cambio (¿sesión vencida o sin permiso?).');
    return r.data;
  }
  const tipoDeValor = { bool: (el) => el.checked, int: (el) => (el.value === '' ? null : parseInt(el.value, 10)), text: (el) => el.value.trim(), date: (el) => el.value || null };
  const ed = (t, pk, campo, tipo) => `data-tabla="${t}" data-pk="${esc(JSON.stringify(pk))}" data-campo="${campo}" data-tipo="${tipo}"`;
  const sw = (attrs, on) => `<label class="sw"><input type="checkbox" ${attrs} ${on ? 'checked' : ''}><span></span></label>`;
  const entrada = (attrs, val, extra) => `<input class="input sm ${extra || ''}" ${attrs} value="${esc(val == null ? '' : val)}">`;
  const opciones = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');

  // Cambio en un control con data-tabla: guarda esa celda.
  async function cambioCelda(el) {
    const t = el.dataset.tabla, pk = JSON.parse(el.dataset.pk), campo = el.dataset.campo;
    const valor = tipoDeValor[el.dataset.tipo](el);
    if (el.dataset.tipo === 'int' && (valor == null || isNaN(valor))) { toast('Escribí un número.', true); return dibujar(); }
    if (el.dataset.req && valor === '') { toast('Este campo no puede quedar vacío.', true); return dibujar(); }
    try {
      const [fila] = await escribir(t, 'update', { [campo]: valor }, pk);
      const i = D[CLAVE_D[t]].findIndex(f => mismo(f, pk)); if (i >= 0) D[CLAVE_D[t]][i] = fila;
      toast('Guardado.');
      if (el.dataset.redibujar) dibujar();
    } catch (e) { toast(msg(e), true); dibujar(); }
  }
  async function cambioTipoSub(el) {
    const fila = { tipo: el.dataset.tipo, subgrupo: el.dataset.sub };
    try {
      if (el.checked) { await escribir('tipo_subgrupos', 'insert', fila); D.tipoSub.push(fila); }
      else { await escribir('tipo_subgrupos', 'delete', null, fila); D.tipoSub = D.tipoSub.filter(f => !mismo(f, fila)); }
      toast('Guardado.');
    } catch (e) { toast(msg(e), true); dibujar(); }
  }
  async function cambioTipoMarca(el) {
    const fila = { tipo: el.dataset.tipo, marca: el.dataset.marca };
    try {
      if (el.checked) { await escribir('tipo_marcas', 'insert', fila); D.tipoMarcas.push(fila); }
      else { await escribir('tipo_marcas', 'delete', null, fila); D.tipoMarcas = D.tipoMarcas.filter(f => !mismo(f, fila)); }
      toast('Guardado.');
    } catch (e) { el.checked = !el.checked; toast(msg(e), true); }
  }
  async function guardarConfig(clave, valor) {
    const fila = { clave, valor, actualizado_en: new Date().toISOString(), actualizado_por: quien() };
    const [r] = await escribir('config', 'upsert', fila);
    const i = D.config.findIndex(c => c.clave === clave); if (i >= 0) D.config[i] = r; else D.config.push(r);
  }
  async function cambioRegla(el) {
    const a = el.dataset.accion;
    try {
      if (a === 'sin-foto') { await guardarConfig('ocultar_sin_foto', el.checked); }
      else if (a === 'precios') { await guardarConfig('ocultar_precios', !el.checked); }
      else if (a === 'temporada-auto') { await guardarConfig('temporadas_auto', { ...(mapas(D).cfg.temporadas_auto || {}), auto: el.checked }); dibujar(); }
      else if (a === 'temporada-inicio') {
        const m = /^(\d{1,2})\/(\d{1,2})$/.exec(el.value.trim()), dia = m && +m[1], mes = m && +m[2];
        if (!m || mes < 1 || mes > 12 || dia < 1 || dia > new Date(2025, mes, 0).getDate()) throw new Error('Escribí la fecha como día/mes, por ejemplo 21/12.');
        const cur = mapas(D).cfg.temporadas_auto || {};
        await guardarConfig('temporadas_auto', { ...cur, inicios: { ...ReglasFecha.INICIOS, ...cur.inicios, [el.dataset.clave]: `${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}` } }); dibujar();
      }
      else if (a === 'compra-meses' || a === 'compra-sin-fecha') {
        const cfg = mapas(D).cfg, cur = { meses: ReglasFecha.mesesCompra(cfg), sin_fecha: !!(cfg.compra && cfg.compra.sin_fecha) };
        if (a === 'compra-sin-fecha') cur.sin_fecha = el.checked;
        else {
          const v = el.value.trim() === '' ? null : Number(el.value);
          if (v !== null && !(Number.isInteger(v) && v >= 1 && v <= 240)) throw new Error('Escribí una cantidad de meses entre 1 y 240, o dejalo vacío.');
          cur.meses = v;
        }
        await guardarConfig('compra', cur); dibujar();
      }
      else if (a === 'temporada') {
        const ocultas = TEMPORADAS.map(t => t[0]).filter(k => !document.querySelector(`[data-accion="temporada"][data-clave="${k}"]`).checked);
        await guardarConfig('temporadas_ocultas', ocultas);
      }
      else if (a === 'wa') {
        const n = el.value.replace(/\D/g, ''); if (!/^\d{8,15}$/.test(n)) throw new Error('Escribí el número completo con código de país, solo dígitos (ej.: 595983715488).');
        await guardarConfig('whatsapp', { numero: n }); el.value = n;
      } else if (a === 'tel') {
        const t = el.value.trim(); if (t.length < 6) throw new Error('Escribí el teléfono.');
        await guardarConfig('telefono', { texto: t });
      }
      else if (a === 'dest-por') {
        const v = parseInt(el.value, 10); if (!(v >= 1 && v <= 6)) throw new Error('Escribí un número entre 1 y 6.');
        const cur = Object.assign({}, mapas(D).cfg.destacados); cur.por_marca = v; await guardarConfig('destacados', cur);
      } else if (a === 'dest-marcas') {
        const lista = [...new Set(el.value.split(/[,\n]/).map(s => s.trim().toUpperCase()).filter(Boolean))];
        const cur = Object.assign({}, mapas(D).cfg.destacados); cur.marcas = lista; await guardarConfig('destacados', cur); el.value = lista.join(', ');
      }
      else if (a === 'nuevos') {
        const v = parseInt(el.value, 10); if (!(v >= 1 && v <= 100)) throw new Error('Escribí un número entre 1 y 100.');
        const cur = Object.assign({}, mapas(D).cfg.nuevos); cur[el.dataset.campo] = v; await guardarConfig('nuevos', cur);
      } else if (a === 'minimo') {
        const clave = el.dataset.clave;
        if (el.value.trim() === '') {
          if (clave === '*') throw new Error('El mínimo general no puede quedar vacío.');
          await escribir('stock_minimo', 'delete', null, { clave }); D.stockMin = D.stockMin.filter(s => s.clave !== clave);
        } else {
          const v = parseInt(el.value, 10); if (!(v >= 0 && v <= 999)) throw new Error('Escribí un número entre 0 y 999.');
          const [r] = await escribir('stock_minimo', 'upsert', { clave, minimo: v });
          const i = D.stockMin.findIndex(s => s.clave === clave); if (i >= 0) D.stockMin[i] = r; else D.stockMin.push(r);
        }
      }
      toast('Guardado.');
    } catch (e) { toast(msg(e), true); dibujar(); }
  }

  // Un solo manejador para todo el contenido del panel
  document.addEventListener('change', async e => {
    const el = e.target; if (!D || !el.closest('#contenido')) return;
    if (el.dataset.tabla) cambioCelda(el);
    else if (el.dataset.accion === 'tipo-sub') cambioTipoSub(el);
    else if (el.dataset.accion) cambioRegla(el);
  });
  document.addEventListener('input', e => {
    const el = e.target; if (!el.closest('#contenido')) return;
    if (el.id === 'f-buscar' || el.id === 'f-cat') filtrarSubgrupos();
    if (el.id === 'fm-q' || el.id === 'fm-sis') filtrarMarcas();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('#contenido [data-acc]'); if (!b || !D) return;
    const acc = b.dataset.acc; b.disabled = true;
    try {
      if (acc === 'alta-sub') {
        const nombre = b.dataset.nombre, cat = document.querySelector(`[data-nueva="${CSS.escape(nombre)}"]`).value;
        await escribir('subgrupos', 'insert', { nombre, categoria: cat }); toast('Subgrupo agregado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-tipo') {
        const et = $('nt-nombre').value.trim(); if (!et) throw new Error('Escribí el nombre del tipo.');
        const clave = et.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!clave || D.tipos.some(t => t.clave === clave)) throw new Error('Ya existe un tipo con ese nombre.');
        await escribir('tipos', 'insert', { clave, etiqueta: et, orden: Math.max(0, ...D.tipos.map(t => t.orden)) + 1, activo: true });
        toast('Tipo creado. Asignale subgrupos desde la pestaña Subgrupos.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-cat') {
        const et = $('nc-nombre').value.trim(); if (!et) throw new Error('Escribí el nombre de la categoría.');
        const clave = et.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!clave || D.categorias.some(c => c.clave === clave)) throw new Error('Ya existe una categoría con ese nombre.');
        await escribir('categorias', 'insert', { clave, etiqueta: et, orden: Math.max(0, ...D.categorias.map(c => c.orden)) + 1, en_filtro: true });
        toast('Categoría creada. Asignale subgrupos con su botón «Subgrupos».'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-cat') {
        const n = D.subgrupos.filter(s => s.categoria === b.dataset.clave).length;
        if (n) throw new Error(`«${b.dataset.nombre}» todavía tiene ${n} subgrupos. Movelos a otra categoría primero (botón «Subgrupos» de la otra).`);
        if (!confirm(`¿Eliminar la categoría «${b.dataset.nombre}»? Se puede restaurar desde el Historial.`)) return;
        await escribir('categorias', 'delete', null, { clave: b.dataset.clave }); toast('Categoría eliminada.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-tipo') {
        const n = D.tipoSub.filter(x => x.tipo === b.dataset.clave).length;
        if (!confirm(`¿Eliminar el tipo «${b.dataset.nombre}»?${n ? ` Se quitan sus ${n} subgrupos asignados.` : ''} Se puede restaurar desde el Historial.`)) return;
        await escribir('tipos', 'delete', null, { clave: b.dataset.clave }); toast('Tipo eliminado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-marca') {
        const tb = b.dataset.lista, dato = LISTAS[tb].dato, inp = $('nm-' + tb);
        const m = inp.value.trim(); if (!m) throw new Error('Escribí el nombre de la marca.');
        if (D[dato].some(x => x.marca.trim().toLowerCase() === m.toLowerCase())) throw new Error('Esa marca ya está en esta lista.');
        const exacta = D.marcasApi.find(x => x.trim().toLowerCase() === m.toLowerCase());
        await escribir(tb, 'insert', { marca: exacta || m, orden: Math.max(0, ...D[dato].map(x => x.orden)) + 1, activo: true }); toast('Marca agregada.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-menu') {
        const m = D.menu.find(x => x.id === Number(b.dataset.id)), n = D.menu.filter(x => x.padre_id === m.id).length;
        if (!confirm(`¿Eliminar «${m.etiqueta}»?${n ? ` También se eliminan sus ${n} submenús.` : ''} Se puede restaurar desde el Historial.`)) return;
        await escribir('menu_items', 'delete', null, { id: m.id }); toast('Eliminado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'restaurar') {
        await restaurar(Number(b.dataset.id));
      }
    } catch (err) { toast(msg(err), true); }
    b.disabled = false;
  });

  // ---- Vistas ----
  const resumenFila = h => {
    const a = h.antes || {}, d = h.despues || {}, ref = h.despues || h.antes || {};
    const quePk = (PK[h.tabla] || []).map(k => ref[k]).filter(v => v != null).join(' · ');
    let det = '';
    if (h.accion === 'UPDATE') {
      det = Object.keys(d).filter(k => k !== 'actualizado_en' && k !== 'actualizado_por' && JSON.stringify(a[k]) !== JSON.stringify(d[k]))
        .map(k => `<span class="muted">${esc(k)}:</span> ${esc(JSON.stringify(a[k]))} → <b>${esc(JSON.stringify(d[k]))}</b>`).join('<br>');
    } else det = grisSi(h.accion === 'INSERT' ? 'Alta' : 'Baja');
    return { quePk, det };
  };

  // Deshace un cambio del historial. El propio cambio queda registrado como uno nuevo.
  async function restaurar(id) {
    const h = D.hist.find(x => x.id === id); if (!h || !PK[h.tabla]) return;
    const { quePk } = resumenFila(h);
    const accionTxt = h.accion === 'UPDATE' ? 'volver al valor anterior' : h.accion === 'INSERT' ? 'eliminar lo que se agregó' : 'volver a crear lo que se borró';
    // ¿Cambió después de este registro? Se compara con el valor actual.
    let aviso2 = '';
    if (h.accion === 'UPDATE' || h.accion === 'INSERT') {
      let q = sb.from(h.tabla).select('*'); Object.entries(pkDe(h.tabla, h.despues)).forEach(([k, v]) => { q = q.eq(k, v); });
      const { data: act } = await q;
      const orden = o => JSON.stringify(Object.entries(o).sort());
      if (!act || !act.length) aviso2 = ' Ojo: este elemento ya no existe.';
      else if (orden(act[0]) !== orden(h.despues)) aviso2 = ' Ojo: después de este cambio se modificó de nuevo; restaurar pisa el valor actual.';
    }
    if (!confirm(`${NOMBRE_T[h.tabla] || h.tabla} «${quePk}»: ${accionTxt}. ¿Restaurar?${aviso2}`)) return;
    if (h.accion === 'UPDATE') { const { antes } = h; const pk = pkDe(h.tabla, h.despues); const v = Object.assign({}, antes); await escribir(h.tabla, 'update', v, pk); }
    else if (h.accion === 'INSERT') await escribir(h.tabla, 'delete', null, pkDe(h.tabla, h.despues));
    else await escribir(h.tabla, 'upsert', h.antes);
    toast('Restaurado.'); D = await cargarDatos(); await refrescarHist(); dibujar();
  }

  function vSubgrupos(d) {
    const { catEt } = mapas(d);
    const nombresBase = new Set(d.subgrupos.map(s => s.nombre.trim().toUpperCase()));
    const sinAsignar = d.api.filter(s => !nombresBase.has(s.trim().toUpperCase()));
    const tiposAct = [...d.tipos].sort((a, b) => a.orden - b.orden);
    const optsCat = d.categorias.map(c => [c.clave, c.etiqueta]);
    const filas = [...d.subgrupos].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre)).map(s => {
      const tipos = tiposAct.filter(t => d.tipoSub.some(x => x.tipo === t.clave && x.subgrupo === s.nombre)).map(t => t.etiqueta);
      const detalle = [tipos.length ? `Tipos: ${tipos.join(', ')}` : 'Sin tipos', s.nota].filter(Boolean).join(' · ');
      return `<div class="menu-fila banner-fila" data-n="${esc(s.nombre.toLowerCase())}" data-c="${esc(s.categoria)}">
        <button type="button" class="banner-abrir" data-subgrupo="${esc(s.nombre)}" title="Editar">
          <span class="banner-nombre"><b>${esc(s.nombre)}</b><span class="muted">${esc(detalle)}</span></span>
          <span class="muted banner-vig">${esc(catEt[s.categoria] || s.categoria)}</span>${s.oculto ? insignia('Oculto', 'no') : insignia('Visible')}</button>
        <button type="button" class="btn btn-outline btn-sm" data-subgrupo="${esc(s.nombre)}">Editar</button></div>`;
    }).join('');
    const alta = sinAsignar.length ? `<div class="alerta"><p style="font-weight:600">Subgrupos de la API sin asignar (${sinAsignar.length})</p><p class="muted" style="margin:2px 0 10px">La web los clasifica con las reglas de respaldo hasta que los agregues.</p>
      <div class="chips">${sinAsignar.map(s => `<span class="alta-sub"><b>${esc(s)}</b><select class="input sm" data-nueva="${esc(s)}">${opciones(optsCat, catDe(s))}</select><button class="btn btn-primary btn-sm" data-acc="alta-sub" data-nombre="${esc(s)}">Agregar</button></span>`).join('')}</div></div>` : '';
    return `<div class="stack">${cabecera('', 'Subgrupos', `${d.subgrupos.length} subgrupos. Tocá uno para editarlo; los cambios se ven en la web en unos minutos.`)}
      ${alta}
      <div class="barra"><input id="f-buscar" class="input" placeholder="Buscar subgrupo…" style="max-width:280px" value="${esc(SG.q)}"><select id="f-cat" class="input" style="max-width:200px"><option value="">Todas las categorías</option>${opciones(optsCat, SG.cat)}</select><span id="f-cuenta" class="muted"></span></div>
      <div class="card menu-lista" id="cuerpo-sub">${filas || '<p class="vacio">Sin subgrupos.</p>'}</div></div>`;
  }
  function filtrarSubgrupos() {
    SG.q = $('f-buscar').value; SG.cat = $('f-cat').value; // se conservan al redibujar
    const q = SG.q.trim().toLowerCase(), c = SG.cat; let n = 0;
    document.querySelectorAll('#cuerpo-sub [data-n]').forEach(tr => { const ok = (!q || tr.dataset.n.includes(q)) && (!c || tr.dataset.c === c); tr.classList.toggle('hidden', !ok); if (ok) n++; });
    $('f-cuenta').textContent = `${n} de ${D.subgrupos.length}`;
  }

  const CAT_BASE = ['calzado', 'ropa', 'accesorio', 'otros'];
  function vTipos(d) {
    const porCat = {}; d.subgrupos.forEach(s => { const c = (porCat[s.categoria] = porCat[s.categoria] || { n: 0, ocultos: 0 }); c.n++; if (s.oculto) c.ocultos++; });
    const cats = tabla(['Categoría', 'Clave', 'Orden', 'En el filtro', { t: 'Subgrupos', d: 1 }, { t: 'Ocultos', d: 1 }, ''],
      [...d.categorias].sort((a, b) => a.orden - b.orden).map(c => { const pk = { clave: c.clave }; return [entrada(ed('categorias', pk, 'etiqueta', 'text') + ' data-req="1"', c.etiqueta), esc(c.clave), entrada(ed('categorias', pk, 'orden', 'int'), c.orden, 'num'), sw(ed('categorias', pk, 'en_filtro', 'bool'), c.en_filtro), (porCat[c.clave] || { n: 0 }).n, (porCat[c.clave] || { ocultos: 0 }).ocultos, `<button class="btn btn-outline btn-sm" data-cat-subs="${esc(c.clave)}">Subgrupos</button>${CAT_BASE.includes(c.clave) ? '' : ` <button class="btn btn-ghost btn-sm" data-acc="borrar-cat" data-clave="${esc(c.clave)}" data-nombre="${esc(c.etiqueta)}">Eliminar</button>`}`]; }));
    const tipos = tabla(['Tipo', 'Orden', 'Activo', 'En el filtro', { t: 'Subgrupos', d: 1 }, { t: 'Marcas', d: 1 }, ''],
      [...d.tipos].sort((a, b) => a.orden - b.orden).map(t => { const pk = { clave: t.clave }; const subs = d.tipoSub.filter(x => x.tipo === t.clave).map(x => x.subgrupo); return [entrada(ed('tipos', pk, 'etiqueta', 'text') + ' data-req="1"', t.etiqueta), entrada(ed('tipos', pk, 'orden', 'int'), t.orden, 'num'), sw(ed('tipos', pk, 'activo', 'bool'), t.activo), sw(ed('tipos', pk, 'en_filtro', 'bool'), t.en_filtro !== false), subs.length, d.tipoMarcas.filter(x => x.tipo === t.clave).length, `<button class="btn btn-outline btn-sm" data-tipo-subs="${esc(t.clave)}">Subgrupos</button> <button class="btn btn-ghost btn-sm" data-acc="borrar-tipo" data-clave="${esc(t.clave)}" data-nombre="${esc(t.etiqueta)}">Eliminar</button>`]; }));
    return `<div class="stack">${cabecera('', 'Tipos y categorías', 'Cómo se agrupan los subgrupos en el catálogo. Los cambios se guardan al instante.')}
      ${seccion('Categorías', `<div class="barra" style="margin-bottom:12px"><input id="nc-nombre" class="input" placeholder="Nueva categoría (ej.: Bolsos)" style="max-width:280px"><button class="btn btn-primary" data-acc="alta-cat">Crear categoría</button></div>${cats}`, 'Se puede cambiar el nombre, el orden y si aparecen en el filtro, y crear categorías nuevas. Calzados, Ropa, Accesorios y Otros no se pueden eliminar (la web las usa por dentro); las que crees sí, cuando no tengan subgrupos.')}
      ${seccion('Tipos', `<div class="barra" style="margin-bottom:12px"><input id="nt-nombre" class="input" placeholder="Nuevo tipo (ej.: Playa)" style="max-width:280px"><button class="btn btn-primary" data-acc="alta-tipo">Crear tipo</button></div>${tipos}`, 'Un tipo agrupa subgrupos de cualquier categoría (se marcan con su botón «Subgrupos»). «Activo» apaga el tipo por completo; «En el filtro» lo muestra u oculta en el filtro del catálogo: apagado, el tipo solo sirve para el menú.')}</div>`;
  }

  function vReglas(d) {
    const { cfg, catEt, minStock } = mapas(d);
    const nu = cfg.nuevos || {};
    const mins = [...d.categorias.filter(c => c.clave !== 'otros').sort((a, b) => a.orden - b.orden).map(c => [c.clave, c.etiqueta, 'Vacío = usa el general']), ['*', 'General (resto)', 'Se aplica a las que no tienen uno propio']]
      .map(([k, et, ayuda]) => `<label class="field"><span>${esc(et)}</span><input class="input sm num" type="number" min="0" max="999" data-accion="minimo" data-clave="${esc(k)}" value="${minStock[k] != null ? minStock[k] : ''}" placeholder="—"><small class="muted">${ayuda}</small></label>`).join('');
    return `<div class="stack">${cabecera('', 'Reglas de visibilidad', 'Qué productos y colores muestra la web. Los cambios se guardan al instante y se ven en unos minutos.')}
      ${seccion('Precios', `<div class="card card-p"><label class="fila-sw">${sw('data-accion="precios"', cfg.ocultar_precios !== true)}<span>Mostrar los precios en la web</span></label></div>`, 'Apagado, ningún visitante ve precios: ni en el catálogo ni en la ficha del producto.')}
      ${seccionTemporadas(cfg)}
      ${seccionCompra(cfg)}
      ${seccionSinonimos(d)}
      ${seccion('Stock mínimo por color', `<div class="card card-p"><div class="grid g4">${mins}</div></div>`, 'Un color con menos unidades en total que el mínimo no se muestra.')}
      ${seccion('Colores sin foto', `<div class="card card-p"><label class="fila-sw">${sw('data-accion="sin-foto"', cfg.ocultar_sin_foto !== false)}<span>Ocultar los colores que no tienen foto</span></label></div>`, 'Cada tarjeta del catálogo es un color; sin foto queda vacía.')}
      ${seccion('Nuevos ingresos (portada)', `<div class="card card-p"><div class="grid g3">
        <label class="field"><span>Tarjetas a mostrar</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="total" value="${nu.total != null ? nu.total : ''}"></label>
        <label class="field"><span>Máximo por marca</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="por_marca" value="${nu.por_marca != null ? nu.por_marca : ''}"></label>
        <label class="field"><span>Últimos productos a revisar</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="pool" value="${nu.pool != null ? nu.pool : ''}"></label></div></div>`, 'Toma los productos de compra más reciente y reparte con un tope por marca.')}
      ${seccion('Más destacados (portada)', `<div class="card card-p"><div class="grid g3">
        <label class="field" style="grid-column:span 2"><span>Marcas (separadas por coma)</span><input class="input" data-accion="dest-marcas" value="${esc(((cfg.destacados || {}).marcas || []).join(', '))}" placeholder="VIA MARTE, RAMARIM, FREE WAY, FERRACINI"><small class="muted">Tal como figuran en el catálogo. Vacío = los más vendidos en general.</small></label>
        <label class="field"><span>Productos por marca</span><input class="input sm num" type="number" min="1" max="6" data-accion="dest-por" value="${(cfg.destacados || {}).por_marca != null ? cfg.destacados.por_marca : ''}"></label></div></div>`, 'De cada marca se eligen al azar productos distintos entre sus más vendidos; cambian en cada visita.')}</div>`;
  }

  // Buscador: «cuando escriban esto, buscar esto otro».
  let SN = null; // sinónimo abierto en la ventana
  const sinonimos = d => (mapas(d).cfg.sinonimos || []);
  function seccionSinonimos(d) {
    const filas = [...sinonimos(d)].sort((a, b) => a.de.localeCompare(b.de)).map(x => [`<b>${esc(x.de)}</b>`, esc(x.a),
      `<button type="button" class="btn btn-outline btn-sm" data-sin="${esc(x.de)}">Editar</button>`]);
    return seccion('Sinónimos del buscador', `<div style="margin-bottom:10px"><button type="button" class="btn btn-primary" data-sin="">Nuevo sinónimo</button></div>${tabla([{ t: 'Si escriben' }, { t: 'Se busca' }, { t: '', d: 1 }], filas, 'Todavía no hay sinónimos.')}`,
      'Para palabras que el buscador no corrige solo. Plurales y errores de una letra en marcas ya se resuelven sin cargarlos.');
  }
  function abrirSinonimo(de, nuevo) {
    const x = sinonimos(D).find(s => s.de === de);
    SN = { de: x ? x.de : null };
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Buscador</p><h2 style="font-size:18px">${x ? 'Editar sinónimo' : 'Sinónimo nuevo'}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><div class="form">
        <label class="field"><span>Si escriben</span><input id="sn-de" class="input" value="${esc(x ? x.de : nuevo || '')}" placeholder="ferrarezzi"></label>
        <label class="field"><span>Se busca</span><input id="sn-a" class="input" value="${esc(x ? x.a : '')}" placeholder="ferracini"></label>
      </div></div>
      <div class="modal-pie">${x ? '<button type="button" class="btn btn-ghost" style="margin-right:auto" data-modal="borrar-sinonimo">Eliminar</button>' : ''}<button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="sn-guardar" data-modal="guardar">Guardar</button></div>`;
    $('modal').classList.remove('hidden');
    $(x || nuevo ? 'sn-a' : 'sn-de').focus();
  }
  async function guardarSinonimo(borrar) {
    const de = $('sn-de').value.trim().toLowerCase(), a = $('sn-a').value.trim().toLowerCase();
    if (!borrar && (!de || !a)) return toast('Completá los dos campos.', true);
    try {
      D = await cargarDatos(); // por si otra persona cargó sinónimos mientras tanto
      const lista = sinonimos(D).filter(x => x.de !== SN.de && x.de !== de);
      if (!borrar) lista.push({ de, a });
      await guardarConfig('sinonimos', lista);
      toast(borrar ? 'Sinónimo eliminado.' : 'Sinónimo guardado. En unos minutos se ve en la web.'); cerrarMarca();
      if (actual() === 'analytics' && AN.datos) $('an-res').innerHTML = pintarAnalytics(AN.datos, ...AN.rangoVisto); else dibujar();
    } catch (e) { toast(msg(e), true); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#contenido [data-sin], #contenido [data-sin-nuevo]');
    if (b && D) abrirSinonimo(b.dataset.sin, b.dataset.sinNuevo);
  });

  const TEMPORADAS = [['VERANO', 'Verano'], ['INVIERNO', 'Invierno']]; // «Atemporada» se muestra siempre
  const fechaLarga = f => new Date(f + 'T12:00:00').toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric' });
  function seccionTemporadas(cfg) {
    const R = ReglasFecha, a = cfg.temporadas_auto || {}, auto = a.auto !== false, inicios = { ...R.INICIOS, ...a.inicios };
    const ocultas = R.temporadasOcultas(cfg);
    const estado = TEMPORADAS.map(([k, n]) => `${n}: <b>${ocultas.includes(k) ? 'oculto' : 'se muestra'}</b>`).join(' · ');
    const detalle = auto
      ? `<p style="margin:10px 0">Hoy es <b>${R.NOMBRES[R.estacion(R.hoy(), a.inicios)].toLowerCase()}</b>. ${estado}.</p>
        <div class="grid g4">${['primavera', 'verano', 'otono', 'invierno'].map(k => `<label class="field"><span>${R.NOMBRES[k]} empieza</span><input class="input sm" data-accion="temporada-inicio" data-clave="${k}" value="${inicios[k].split('-').reverse().join('/')}" placeholder="día/mes"><small class="muted">${k === 'verano' ? 'Oculta invierno' : k === 'invierno' ? 'Oculta verano' : 'Muestra todo'}</small></label>`).join('')}</div>`
      : TEMPORADAS.map(([k, n]) => `<label class="fila-sw">${sw(`data-accion="temporada" data-clave="${k}"`, !ocultas.includes(k))}<span>${n}</span></label>`).join('');
    return seccion('Temporadas', `<div class="card card-p"><label class="fila-sw">${sw('data-accion="temporada-auto"', auto)}<span><b>Automático según la estación del año</b></span></label>${detalle}</div>`,
      'Los productos de todo el año (atemporada) se muestran siempre. La temporada de cada producto viene del sistema.');
  }
  function seccionCompra(cfg) {
    const R = ReglasFecha, meses = R.mesesCompra(cfg), desde = R.compraDesde(cfg);
    return seccion('Antigüedad de los productos', `<div class="card card-p"><label class="field"><span>Mostrar lo comprado en los últimos (meses)</span><input class="input sm num" type="number" min="1" max="240" data-accion="compra-meses" value="${meses || ''}" placeholder="—"><small class="muted">${desde ? `Hoy: compras desde el ${fechaLarga(desde)}. Avanza solo cada mes.` : 'Vacío: se muestran todos, sin límite de fecha.'}</small></label>
      <label class="fila-sw">${sw('data-accion="compra-sin-fecha"', !!(cfg.compra && cfg.compra.sin_fecha))}<span>Mostrar también los que no tienen fecha de compra</span></label></div>`,
      'Cuenta la última compra de cada producto: si uno viejo se vuelve a comprar, aparece otra vez.');
  }

  const SIS = { EU: 'Europea', BR: 'Brasileña' };
  function vMarcas(d) {
    const info = Object.fromEntries(d.marcasInfo.map(m => [m.marca.trim().toUpperCase(), m]));
    const enLista = lista => new Set(lista.filter(m => m.activo).map(m => m.marca.trim().toUpperCase()));
    const enCinta = enLista(d.marcas), enGrilla = enLista(d.grilla);
    const catEt = mapas(d).catEt;
    const nombres = [...new Set([...d.marcasApi, ...d.marcasInfo.map(m => m.marca)])].sort((a, b) => a.localeCompare(b));
    const filas = nombres.map(m => {
      const i = info[m.trim().toUpperCase()] || {}, clave = m.trim().toUpperCase();
      const donde = [enCinta.has(clave) && 'Cinta', enGrilla.has(clave) && 'Nuestras marcas'].filter(Boolean);
      const enPortada = donde.length > 0;
      return `<tr data-n="${esc(m.toLowerCase())}" data-s="${i.sistema || ''}" data-l="${i.logo ? 1 : 0}" data-p="${enPortada ? 1 : 0}" data-o="${i.oculta ? 1 : 0}">
        <td>${i.logo ? `<img class="logo-mini" src="${esc(i.logo)}" alt="" loading="lazy">` : '<span class="logo-mini vacio"></span>'}</td>
        <td><b>${esc(m)}</b>${i.nombre_visible ? `<br><span class="muted">Se muestra como «${esc(i.nombre_visible)}»</span>` : ''}${d.marcasApi.includes(m) ? '' : '<br>' + insignia('Ya no está en el sistema', 'no')}</td>
        <td>${i.sistema ? insignia(SIS[i.sistema], 'pri') : grisSi('—')}</td>
        <td>${i.sistema ? (i.categorias_talle || []).map(c => esc(catEt[c] || c)).join(', ') || grisSi('Ninguna') : grisSi('—')}</td>
        <td>${enPortada ? donde.map(x => insignia(x)).join(' ') : grisSi('—')}</td>
        <td>${i.oculta ? insignia('Desactivada', 'rojo') : insignia('Activa')}</td>
        <td class="r"><button class="btn btn-outline btn-sm" data-marca-editar="${esc(m)}">Editar</button></td></tr>`;
    }).join('');
    return `<div class="stack">${cabecera('', 'Marcas', 'Datos de cada marca: activarla o desactivarla, numeración de talles, y logo y lugar en la portada. Tocá «Editar» para abrir el detalle.')}
      <div class="barra"><input id="fm-q" class="input" placeholder="Buscar marca…" style="max-width:260px"><select id="fm-sis" class="input" style="max-width:220px"><option value="">Todas</option><option value="-">Sin numeración definida</option><option value="EU">Numeración europea</option><option value="BR">Numeración brasileña</option><option value="logo">Con logo</option><option value="sinlogo">Sin logo</option><option value="portada">En la portada</option><option value="ocultas">Desactivadas</option></select><span id="fm-cuenta" class="muted"></span></div>
      <div class="tabla"><table><thead><tr><th>Logo</th><th>Marca</th><th>Numeración</th><th>Aplica a</th><th>En portada</th><th>Estado</th><th></th></tr></thead><tbody id="cuerpo-marcas">${filas}</tbody></table></div></div>`;
  }
  function filtrarMarcas() {
    const q = $('fm-q').value.trim().toLowerCase(), f = $('fm-sis').value; let n = 0;
    const pasa = tr => !f || (f === '-' ? !tr.dataset.s : f === 'logo' ? tr.dataset.l === '1' : f === 'sinlogo' ? tr.dataset.l === '0' : f === 'portada' ? tr.dataset.p === '1' : f === 'ocultas' ? tr.dataset.o === '1' : tr.dataset.s === f);
    document.querySelectorAll('#cuerpo-marcas tr').forEach(tr => { const ok = (!q || tr.dataset.n.includes(q)) && pasa(tr); tr.classList.toggle('hidden', !ok); if (ok) n++; });
    const total = document.querySelectorAll('#cuerpo-marcas tr').length;
    const rs = [...document.querySelectorAll('#cuerpo-marcas tr')];
    $('fm-cuenta').textContent = `${n} de ${total} · ${rs.filter(t => t.dataset.s).length} con numeración · ${rs.filter(t => t.dataset.l === '1').length} con logo · ${rs.filter(t => t.dataset.p === '1').length} en portada · ${rs.filter(t => t.dataset.o === '1').length} desactivadas`;
  }

  // ---- Detalle de una marca (ventana) ----
  let MA = null; // estado de la marca que se está editando
  function abrirMarca(marca, lista) {
    const i = D.marcasInfo.find(m => m.marca.trim().toUpperCase() === marca.trim().toUpperCase()) || null;
    if (i) marca = i.marca;
    const hallar = l => D[l].find(m => m.marca.trim().toUpperCase() === marca.trim().toUpperCase()) || null;
    const p = hallar('marcas'), g = hallar('grilla');
    MA = { marca, info: i, cinta: p, grilla: g, lista, archivo: null, quitarLogo: false };
    const cats = D.categorias.filter(c => c.clave !== 'otros').sort((a, b) => a.orden - b.orden);
    const aplica = i ? (i.categorias_talle || []) : ['calzado'];
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Marca</p><h2 style="font-size:18px">${esc(marca)}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="tabs" role="tablist"><button type="button" class="tab on" data-tab="datos" role="tab">Datos</button><button type="button" class="tab" data-tab="portada" role="tab">Portada</button></div>
      <div class="modal-body">
        <div id="tab-datos" class="form">
          <div class="oculta-box"><label class="fila-sw">${sw('id="ma-activa"', !(i && i.oculta))}<span><b>Marca activa</b><br><span class="muted" style="font-size:12px">Apagada: no se muestran sus productos en la web (catálogo, nuevos ingresos, destacados, búsqueda ni ficha) y se quita de los filtros y de la portada.</span></span></label></div>
          <div class="grid g2">
            <label class="field"><span>Numeración de los talles</span><select id="ma-sis" class="input">${opciones([['', 'Sin definir'], ['EU', 'Europea'], ['BR', 'Brasileña']], (i && i.sistema) || '')}</select></label>
            <div class="field"><span>La numeración aplica a</span><div class="chks" style="padding-top:6px">${cats.map(c => `<label class="chk"><input type="checkbox" name="ma-cat" value="${esc(c.clave)}" ${aplica.includes(c.clave) ? 'checked' : ''}>${esc(c.etiqueta)}</label>`).join('')}</div></div>
          </div>
          <label class="field"><span>Nota interna (no se publica)</span><input id="ma-nota" class="input" value="${esc((i && i.nota) || '')}"></label>
        </div>
        <div id="tab-portada" class="form hidden">
          <div class="grid g2">
            <label class="fila-sw field" style="padding-top:4px">${sw('id="ma-cinta"', !!(p && p.activo))}<span style="margin:0;font-size:14px;color:var(--foreground)">Mostrar en la cinta de logos</span></label>
            <label class="fila-sw field" style="padding-top:4px">${sw('id="ma-grilla"', !!(g && g.activo))}<span style="margin:0;font-size:14px;color:var(--foreground)">Mostrar en «Nuestras marcas»</span></label>
          </div>
          <p class="muted" style="font-size:12px">En la cinta, las marcas nuevas van al final. El orden de «Nuestras marcas» se cambia en Portada.</p>
          <label class="field"><span>Nombre para mostrar en la portada</span><input id="ma-nombre" class="input" value="${esc((i && i.nombre_visible) || '')}" placeholder="${esc(marca)}"><small class="muted">Vacío = se usa el nombre del sistema.</small></label>
          <div class="ma-logo"><div id="ma-prev" class="ma-prev">${i && i.logo ? `<img src="${esc(i.logo)}" alt="">` : '<span class="muted">Sin logo</span>'}</div>
            <div><span class="lbl">Logo</span><p class="muted" style="font-size:12px;margin:2px 0 8px">PNG o WebP con fondo transparente, ancho mínimo 150 px, hasta 1 MB. Aparece en «Nuestras marcas» de la portada.</p>
              <div class="chips"><label class="btn btn-outline btn-sm">Elegir imagen<input id="ma-archivo" type="file" hidden accept="image/webp,image/png,image/jpeg"></label><button type="button" id="ma-quitar" class="btn btn-ghost btn-sm" ${i && i.logo ? '' : 'hidden'}>Quitar logo</button></div></div></div>
        </div>
      </div>
      <div class="modal-pie">${lista ? `<button type="button" class="btn btn-ghost" style="margin-right:auto" data-modal="quitar-lista">Quitar de ${LISTAS[lista].de}</button>` : ''}<button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="ma-guardar" data-modal="guardar">Guardar</button></div>`;
    $('modal').classList.remove('hidden');
    if (lista) document.querySelector('#modal [data-tab="portada"]').click();
    $('ma-archivo').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return; MA.archivo = f; MA.quitarLogo = false;
      $('ma-prev').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`; $('ma-quitar').hidden = false;
    });
    $('ma-quitar').addEventListener('click', () => { MA.archivo = null; MA.quitarLogo = true; $('ma-archivo').value = ''; $('ma-prev').innerHTML = '<span class="muted">Sin logo</span>'; $('ma-quitar').hidden = true; });
  }
  let TS = null; // tipo cuyos subgrupos se están marcando
  const cerrarMarca = () => { $('modal').classList.add('hidden'); MA = null; MN = null; BN = null; CU = null; SB = null; SN = null; if (TS) { TS = null; if (D) dibujar(); } };
  function abrirTipoSubs(clave) {
    const t = D.tipos.find(x => x.clave === clave); if (!t) return;
    TS = clave;
    const catEt = mapas(D).catEt;
    const porCat = {};
    [...D.subgrupos].sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(s => { (porCat[s.categoria] = porCat[s.categoria] || []).push(s); });
    const grupos = [...D.categorias].sort((a, b) => a.orden - b.orden).filter(c => porCat[c.clave]).map(c => `<div class="ts-grupo" data-c="${esc(c.clave)}"><p class="ts-cat">${esc(c.etiqueta)}</p><div class="chks">${porCat[c.clave].map(s => `<label class="chk" data-n="${esc(s.nombre.toLowerCase())}"><input type="checkbox" data-accion="tipo-sub" data-tipo="${esc(clave)}" data-sub="${esc(s.nombre)}" ${D.tipoSub.some(x => x.tipo === clave && x.subgrupo === s.nombre) ? 'checked' : ''}>${esc(s.nombre)}${s.oculto ? ' <span class="muted">(oculto)</span>' : ''}</label>`).join('')}</div></div>`).join('');
    const marcasBase = new Set(D.tipoMarcas.filter(x => x.tipo === clave).map(x => x.marca));
    const todasMarcas = [...new Set([...D.marcasApi.map(m => m.trim().toUpperCase()), ...marcasBase])].filter(m => marcasBase.has(m) || !/MUESTRA|\.MP$/i.test(m)).sort((a, b) => a.localeCompare(b));
    const marcasHtml = `<div class="ts-grupo" id="ts-marcas"><p class="ts-cat">Marcas completas (todos sus productos)</p><div class="chks">${todasMarcas.map(m => `<label class="chk" data-n="${esc(m.toLowerCase())}"><input type="checkbox" data-accion="tipo-marca" data-tipo="${esc(clave)}" data-marca="${esc(m)}" ${marcasBase.has(m) ? 'checked' : ''}>${esc(m)}</label>`).join('')}</div></div>`;
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Contenido del tipo</p><h2 style="font-size:18px">${esc(t.etiqueta)}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><p class="muted" style="margin-bottom:10px">Un producto entra en este tipo si su <b>subgrupo</b> está marcado o si su <b>marca</b> está marcada (se suman). Marcar una marca incluye todos sus productos, útil cuando el sistema no separa bien lo deportivo de lo casual. Cada casilla se guarda al instante.</p>
        <div style="display:flex;gap:8px;margin-bottom:12px"><input id="ts-q" class="input" placeholder="Buscar subgrupo o marca…"><button type="button" class="btn btn-outline" id="ts-ir-marcas">Ir a marcas ↓</button></div>
        <div class="ts-lista">${grupos}${marcasHtml}</div></div>
      <div class="modal-pie"><button type="button" class="btn btn-primary" data-modal="cerrar">Listo</button></div>`;
    $('modal').classList.remove('hidden'); $('ts-q').focus();
  }
  // Subgrupos de una categoría: cada subgrupo pertenece a una sola; marcarlo acá lo mueve a esta categoría.
  function abrirCatSubs(clave) {
    const c = D.categorias.find(x => x.clave === clave); if (!c) return;
    TS = 'cat:' + clave;
    const porCat = {};
    [...D.subgrupos].sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(s => { (porCat[s.categoria] = porCat[s.categoria] || []).push(s); });
    const orden = [clave, ...[...D.categorias].sort((a, b) => a.orden - b.orden).map(x => x.clave).filter(k => k !== clave)];
    const grupos = orden.filter(k => porCat[k]).map(k => { const cat = D.categorias.find(x => x.clave === k);
      return `<div class="ts-grupo"><p class="ts-cat">${k === clave ? 'En esta categoría' : 'Ahora en ' + esc(cat ? cat.etiqueta : k)}</p><div class="chks">${porCat[k].map(s => `<label class="chk" data-n="${esc(s.nombre.toLowerCase())}"><input type="checkbox" data-accion="cat-sub" data-cat="${esc(clave)}" data-sub="${esc(s.nombre)}" ${k === clave ? 'checked' : ''}>${esc(s.nombre)}${s.oculto ? ' <span class="muted">(oculto)</span>' : ''}</label>`).join('')}</div></div>`; }).join('');
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Subgrupos de la categoría</p><h2 style="font-size:18px">${esc(c.etiqueta)}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><p class="muted" style="margin-bottom:10px">Un subgrupo pertenece a una sola categoría. Marcá uno de otra categoría para traerlo acá; para sacarlo de esta, desmarcalo y elegí a cuál pasa. Se guarda al instante.</p>
        <input id="ts-q" class="input" placeholder="Buscar subgrupo…" style="margin-bottom:12px">
        <div class="ts-lista">${grupos}</div></div>
      <div class="modal-pie"><button type="button" class="btn btn-primary" data-modal="cerrar">Listo</button></div>`;
    $('modal').classList.remove('hidden'); $('ts-q').focus();
  }
  async function cambioCatSub(el) {
    if (!el.checked) {
      // Un subgrupo siempre tiene categoría: al desmarcarlo se pregunta a cuál pasa.
      el.checked = true;
      const label = el.closest('label'); if (label.querySelector('select')) return;
      const otras = D.categorias.filter(c => c.clave !== el.dataset.cat).sort((a, b) => a.orden - b.orden);
      const sel = document.createElement('select'); sel.className = 'input sm'; sel.style.cssText = 'margin-left:6px;max-width:150px';
      sel.innerHTML = '<option value="">Pasar a…</option>' + otras.map(c => `<option value="${esc(c.clave)}">${esc(c.etiqueta)}</option>`).join('');
      sel.addEventListener('click', ev => ev.preventDefault());
      sel.addEventListener('change', async ev => {
        ev.stopPropagation();
        if (!sel.value) return;
        try {
          await escribir('subgrupos', 'update', { categoria: sel.value }, { nombre: el.dataset.sub });
          const s = D.subgrupos.find(x => x.nombre === el.dataset.sub); if (s) s.categoria = sel.value;
          toast('Movido a ' + sel.options[sel.selectedIndex].text + '.');
          abrirCatSubs(el.dataset.cat);
        } catch (e) { toast(msg(e), true); sel.value = ''; }
      });
      label.appendChild(sel); sel.focus();
      return;
    }
    try {
      await escribir('subgrupos', 'update', { categoria: el.dataset.cat }, { nombre: el.dataset.sub });
      const s = D.subgrupos.find(x => x.nombre === el.dataset.sub); if (s) s.categoria = el.dataset.cat;
      toast('Movido.');
    } catch (e) { el.checked = false; toast(msg(e), true); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tipo-subs]'), c = e.target.closest('[data-cat-subs]');
    if (b && D) abrirTipoSubs(b.dataset.tipoSubs); else if (c && D) abrirCatSubs(c.dataset.catSubs);
  });
  document.addEventListener('change', e => {
    const el = e.target; if (!D || !el.closest('#modal')) return;
    if (el.dataset.accion === 'tipo-sub') cambioTipoSub(el); else if (el.dataset.accion === 'cat-sub') cambioCatSub(el); else if (el.dataset.accion === 'tipo-marca') cambioTipoMarca(el);
  });
  document.addEventListener('click', e => { if (e.target.id === 'ts-ir-marcas') { const m = $('ts-marcas'); m.hidden = false; $('ts-marcas').scrollIntoView({ block: 'start' }); } });
  document.addEventListener('input', e => {
    if (e.target.id !== 'ts-q') return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.ts-lista .chk').forEach(l => { l.hidden = !!q && !l.dataset.n.includes(q); });
    document.querySelectorAll('.ts-grupo').forEach(g => { g.hidden = ![...g.querySelectorAll('.chk')].some(l => !l.hidden); });
  });
  async function quitarDeLista() {
    const tb = MA.lista, fila = tb === 'marcas_cinta' ? MA.cinta : MA.grilla; if (!fila) return;
    if (!confirm(`¿Quitar «${fila.marca}» de ${LISTAS[tb].de}? Se puede restaurar desde el Historial.`)) return;
    try {
      await escribir(tb, 'delete', null, { marca: fila.marca });
      toast('Marca quitada.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) { toast(msg(e), true); }
  }
  async function guardarMarca() {
    const btn = $('ma-guardar'); btn.disabled = true;
    try {
      const marca = MA.marca, i = MA.info, p = MA.cinta;
      let logo = i ? i.logo : null, viejo = null;
      if (MA.archivo) { viejo = logo; logo = await subirImagen(MA.archivo, CFG_LOGO); }
      else if (MA.quitarLogo) { viejo = logo; logo = null; }
      const sis = $('ma-sis').value || null;
      const cats = [...document.querySelectorAll('[name=ma-cat]:checked')].map(x => x.value);
      if (sis && !cats.length) throw new Error('Elegí al menos una categoría a la que aplique la numeración.');
      await escribir('marcas', 'upsert', { marca, oculta: !$('ma-activa').checked, sistema: sis, categorias_talle: cats, logo, nombre_visible: $('ma-nombre').value.trim() || null, nota: $('ma-nota').value.trim() || null });
      if (viejo && viejo !== logo) await delArchivo(viejo);
      for (const [tb, fila, id] of [['marcas_cinta', MA.cinta, 'ma-cinta'], ['marcas_grilla', MA.grilla, 'ma-grilla']]) {
        const quiere = $(id).checked;
        if (fila) { if (fila.activo !== quiere) await escribir(tb, 'update', { activo: quiere }, { marca: fila.marca }); }
        else if (quiere) await escribir(tb, 'insert', { marca, orden: Math.max(0, ...D[LISTAS[tb].dato].map(x => x.orden)) + 1, activo: true });
      }
      toast('Marca guardada.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) { toast(msg(e), true); btn.disabled = false; }
  }
  $('modal').addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { document.querySelectorAll('#modal .tab').forEach(t => t.classList.toggle('on', t === tab)); ['datos', 'portada'].forEach(k => $('tab-' + k).classList.toggle('hidden', k !== tab.dataset.tab)); }
    else if (e.target.id === 'modal' || e.target.closest('[data-modal=cerrar]')) cerrarMarca();
    else if (e.target.closest('[data-modal=guardar]')) (SN ? guardarSinonimo() : SB ? guardarSubgrupo() : CU ? guardarCuadro() : BN ? guardarBanner() : MN ? guardarMenu() : guardarMarca());
    else if (e.target.closest('[data-modal=borrar-banner]')) borrarBanner();
    else if (e.target.closest('[data-modal=borrar-sinonimo]')) guardarSinonimo(true);
    else if (e.target.closest('[data-modal=quitar-lista]')) quitarDeLista();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && (MA || MN || BN || CU || SB || SN)) cerrarMarca(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-marca-editar]'); if (b && D) abrirMarca(b.dataset.marcaEditar, b.dataset.enLista); });

  // ---- Menú principal del sitio ----
  // Mismos 4 grupos que el filtro del catálogo: Unisex entra en Femenino y Masculino; Infantil unisex y Junior entran en Infantil.
  const GENEROS = [['FEMENINO', 'Femenino (incluye unisex)'], ['MASCULINO', 'Masculino (incluye unisex)'], ['INFANTIL FEMENINO', 'Infantil femenino (incluye junior y unisex)'], ['INFANTIL MASCULINO', 'Infantil masculino (incluye junior y unisex)']];
  const ORDENES = [['', 'Más vendidos (por defecto)'], ['nuevos', 'Nuevos ingresos'], ['precio_asc', 'Precio: menor a mayor'], ['precio_desc', 'Precio: mayor a menor']];
  const hijosDe = (d, id) => d.menu.filter(m => m.padre_id === id).sort((a, b) => a.orden - b.orden || a.id - b.id);
  const resumenFiltro = (m, d) => {
    if (m.enlace) return `Enlace: ${esc(m.enlace)}`;
    const et = Object.fromEntries(d.categorias.map(c => [c.clave, c.etiqueta])), te = Object.fromEntries(d.tipos.map(t => [t.clave, t.etiqueta]));
    const partes = [];
    if ((m.cats || []).length) partes.push('Categoría: ' + m.cats.map(c => et[c] || c).join(', '));
    if ((m.tipos || []).length) partes.push('Tipo: ' + m.tipos.map(t => te[t] || t).join(', '));
    if ((m.grupos || []).length) partes.push('Género: ' + m.grupos.map(g => (GENEROS.find(x => x[0] === g) || [0, g])[1]).join(', '));
    if (m.marca) partes.push('Marca: ' + m.marca);
    if (m.ord) partes.push('Orden: ' + (ORDENES.find(o => o[0] === m.ord) || [0, m.ord])[1]);
    return partes.length ? esc(partes.join(' · ')) : 'Todo el catálogo';
  };
  function filaMenu(m, d, nivel, pos, total) {
    const pk = { id: m.id };
    return `<div class="menu-fila ${nivel ? 'sub' : ''}" ${nivel ? `data-mid="${m.id}"` : ''}>
      <span class="arrastre" data-id="${m.id}" title="Arrastrá para ordenar" aria-label="Arrastrar para ordenar"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg></span>
      <div class="menu-info"><b>${esc(m.etiqueta)}</b><span class="muted">${resumenFiltro(m, d)}</span></div>
      <div class="menu-acc">
        ${sw(ed('menu_items', pk, 'activo', 'bool'), m.activo)}
        ${nivel ? '' : `<button class="btn btn-outline btn-sm" data-menu-nuevo="${m.id}">+ Submenú</button>`}
        <button class="btn btn-outline btn-sm" data-menu-editar="${m.id}">Editar</button>
        <button class="btn btn-ghost btn-sm" data-acc="borrar-menu" data-id="${m.id}">Eliminar</button>
      </div></div>`;
  }
  function vMenu(d) {
    const tops = hijosDe(d, null);
    const html = tops.map((t, i) => {
      const hs = hijosDe(d, t.id);
      return `<div class="card menu-bloque" data-mid="${t.id}">${filaMenu(t, d, 0, i, tops.length)}${hs.length ? `<div class="menu-hijos">${hs.map((h, j) => filaMenu(h, d, 1, j, hs.length)).join('')}</div>` : ''}</div>`;
    }).join('');
    return `<div class="stack">${cabecera('', 'Menú del sitio', 'Los botones de la barra principal y los submenús que se despliegan al pasar el mouse. Cada uno lleva a un catálogo filtrado o a un enlace. Los cambios se ven en la web en unos minutos.')}
      <div class="barra"><button class="btn btn-primary" data-menu-nuevo="0">+ Agregar botón</button><span class="muted">${tops.length} botones · ${d.menu.length - tops.length} submenús</span></div>
      ${html || '<p class="vacio">No hay botones: la web usa el menú de respaldo (Femenino, Masculino, Infantil, Deportes).</p>'}</div>`;
  }

  let MN = null; // botón o submenú que se está creando/editando
  function abrirMenu(id, padreId) {
    const m = id ? D.menu.find(x => x.id === id) : null;
    MN = { id, padre: m ? m.padre_id : padreId };
    const padre = MN.padre ? D.menu.find(x => x.id === MN.padre) : null;
    const v = m || { etiqueta: '', activo: true, enlace: null, cats: [], tipos: [], grupos: [], marca: null, ord: null };
    const marcas = [...new Set(D.marcasApi)].filter(x => !/MUESTRA|\.MP$/i.test(x)).sort((a, b) => a.localeCompare(b));
    const chk = (name, val, txt, on) => `<label class="chk"><input type="checkbox" name="${name}" value="${esc(val)}" ${on ? 'checked' : ''}>${esc(txt)}</label>`;
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">${padre ? `Submenú de «${esc(padre.etiqueta)}»` : 'Botón del menú principal'}</p><h2 style="font-size:18px">${m ? esc(m.etiqueta) : (padre ? 'Nuevo submenú' : 'Nuevo botón')}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><div class="form">
        <div class="grid g2">
          <label class="field"><span>Nombre del ${padre ? 'submenú' : 'botón'}</span><input id="mn-nombre" class="input" value="${esc(v.etiqueta)}" maxlength="40" placeholder="Ej.: Zapatillas"></label>
          <label class="field"><span>Al hacer clic lleva a</span><select id="mn-destino" class="input">${opciones([['filtro', 'Catálogo filtrado'], ['enlace', 'Un enlace propio']], v.enlace ? 'enlace' : 'filtro')}</select></label>
        </div>
        <div id="mn-filtro" class="form ${v.enlace ? 'hidden' : ''}">
          <p class="muted" style="font-size:12px">Elegí qué productos se muestran. Lo que no marques no filtra. Dentro de un mismo grupo se suman (por ejemplo Femenino y Unisex).</p>
          <div class="field"><span>Categoría</span><div class="chks">${D.categorias.filter(c => c.en_filtro).sort((a, b) => a.orden - b.orden).map(c => chk('mn-cat', c.clave, c.etiqueta, v.cats.includes(c.clave))).join('')}</div></div>
          <div class="field"><span>Tipo</span><div class="chks">${[...D.tipos].filter(t => t.activo).sort((a, b) => a.orden - b.orden).map(t => chk('mn-tipo', t.clave, t.etiqueta, v.tipos.includes(t.clave))).join('')}</div></div>
          <div class="field"><span>Género / edad</span><div class="chks">${GENEROS.map(([k, t]) => chk('mn-gen', k, t, v.grupos.includes(k))).join('')}</div></div>
          <div class="grid g2">
            <label class="field"><span>Marca</span><select id="mn-marca" class="input"><option value="">Todas</option>${opciones(marcas.map(x => [x, x]), v.marca || '')}</select></label>
            <label class="field"><span>Orden</span><select id="mn-ord" class="input">${opciones(ORDENES, v.ord || '')}</select></label>
          </div>
        </div>
        <label id="mn-enlace-box" class="field ${v.enlace ? '' : 'hidden'}"><span>Enlace</span><input id="mn-enlace" class="input" value="${esc(v.enlace || '')}" placeholder="empresa  ·  catalogo.html?marca=TOPPER  ·  https://…"><small class="muted">Una página del sitio o una dirección que empiece con https://</small></label>
        <p class="muted" style="font-size:12px">Enlace resultante: <b id="mn-prev" style="color:var(--foreground);word-break:break-all"></b></p>
        <label class="fila-sw field">${sw('id="mn-activo"', v.activo)}<span style="margin:0;font-size:14px;color:var(--foreground)">Visible en el menú</span></label>
      </div></div>
      <div class="modal-pie"><button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="mn-guardar" data-modal="guardar">Guardar</button></div>`;
    $('modal').classList.remove('hidden'); $('mn-nombre').focus();
    const leer = () => ({
      enlace: $('mn-destino').value === 'enlace' ? $('mn-enlace').value.trim() : null,
      cats: [...document.querySelectorAll('[name=mn-cat]:checked')].map(x => x.value), tipos: [...document.querySelectorAll('[name=mn-tipo]:checked')].map(x => x.value),
      grupos: [...document.querySelectorAll('[name=mn-gen]:checked')].map(x => x.value), marca: $('mn-marca').value || null, ord: $('mn-ord').value || null,
    });
    const prev = () => { const x = leer(); $('mn-prev').textContent = x.enlace !== null && x.enlace !== '' && !enlaceSeguro(x.enlace) ? '(enlace no válido)' : menuHref(x); };
    $('mn-destino').addEventListener('change', () => { const e = $('mn-destino').value === 'enlace'; $('mn-filtro').classList.toggle('hidden', e); $('mn-enlace-box').classList.toggle('hidden', !e); prev(); });
    $('modal-cuerpo').addEventListener('input', prev); $('modal-cuerpo').addEventListener('change', prev); prev();
    MN.leer = leer;
  }
  async function guardarMenu() {
    const btn = $('mn-guardar'); btn.disabled = true;
    try {
      const nombre = $('mn-nombre').value.trim(); if (!nombre) throw new Error('Escribí el nombre.');
      const f = MN.leer();
      if ($('mn-destino').value === 'enlace') { if (!f.enlace) throw new Error('Escribí el enlace.'); if (!enlaceSeguro(f.enlace)) throw new Error('El enlace no es válido: usá una página del sitio o una dirección https://.'); }
      const valores = { etiqueta: nombre, activo: $('mn-activo').checked, enlace: f.enlace, cats: f.cats, tipos: f.tipos, grupos: f.grupos, marca: f.marca, ord: f.ord };
      if (MN.id) await escribir('menu_items', 'update', valores, { id: MN.id });
      else await escribir('menu_items', 'insert', { ...valores, padre_id: MN.padre || null, orden: Math.max(0, ...D.menu.filter(x => (x.padre_id || null) === (MN.padre || null)).map(x => x.orden)) + 1 });
      toast('Guardado.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) { toast(msg(e), true); btn.disabled = false; }
  }
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-menu-nuevo]'), ed2 = e.target.closest('[data-menu-editar]');
    if (n && D) abrirMenu(null, Number(n.dataset.menuNuevo) || null);
    else if (ed2 && D) abrirMenu(Number(ed2.dataset.menuEditar), null);
  });
  // Ordenar arrastrando el asa: los botones entre sí y los submenús dentro de su botón.
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.arrastre'); if (!h || !D || e.button > 0) return;
    const m = D.menu.find(x => x.id === Number(h.dataset.id)); if (!m) return;
    e.preventDefault();
    const unidad = m.padre_id ? h.closest('.menu-fila') : h.closest('.menu-bloque'), cont = unidad.parentElement;
    const hermanos = () => [...cont.children].filter(el => el.dataset.mid);
    const antes = hermanos().map(el => el.dataset.mid).join();
    unidad.classList.add('arrastrando'); document.body.classList.add('arrastrando-menu');
    const mover = ev => {
      const otros = hermanos().filter(el => el !== unidad);
      const ref = otros.find(el => { const r = el.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) || null;
      if (ref ? unidad.nextElementSibling !== ref : unidad !== otros[otros.length - 1]) cont.insertBefore(unidad, ref);
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > innerHeight - 70) window.scrollBy(0, 14);
    };
    const fin = async ev => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); window.removeEventListener('blur', fin);
      unidad.classList.remove('arrastrando'); document.body.classList.remove('arrastrando-menu');
      const ids = hermanos().map(el => Number(el.dataset.mid));
      if (ev.type === 'pointercancel' || ev.type === 'blur' || ids.join() === antes) { if (ids.join() !== antes) { D = await cargarDatos(); dibujar(); } return; }
      try {
        for (let k = 0; k < ids.length; k++) {
          const it = D.menu.find(x => x.id === ids[k]);
          if (it.orden !== k + 1) await escribir('menu_items', 'update', { orden: k + 1 }, { id: ids[k] });
        }
        toast('Orden guardado.');
      } catch (err) { toast('No se pudo guardar el orden: ' + (err.message || err), true); }
      D = await cargarDatos(); dibujar();
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin); window.addEventListener('blur', fin);
  });

  // Ordenar las marcas de la cinta y de «Nuestras marcas» arrastrando el asa.
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.arrastre[data-lista]'); if (!h || !D || e.button > 0) return;
    const tb = h.dataset.lista, dato = LISTAS[tb].dato, clave = LISTAS[tb].clave || 'marca', unidad = h.closest('.menu-fila'), cont = unidad.parentElement;
    e.preventDefault();
    const hermanos = () => [...cont.children].filter(el => el.dataset.mid);
    const antes = hermanos().map(el => el.dataset.mid).join('|');
    unidad.classList.add('arrastrando'); document.body.classList.add('arrastrando-menu');
    const mover = ev => {
      const otros = hermanos().filter(el => el !== unidad);
      const ref = otros.find(el => { const r = el.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) || null;
      if (ref ? unidad.nextElementSibling !== ref : unidad !== otros[otros.length - 1]) cont.insertBefore(unidad, ref);
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > innerHeight - 70) window.scrollBy(0, 14);
    };
    const fin = async ev => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); window.removeEventListener('blur', fin);
      unidad.classList.remove('arrastrando'); document.body.classList.remove('arrastrando-menu');
      const marcas = hermanos().map(el => el.dataset.mid);
      if (ev.type === 'pointercancel' || ev.type === 'blur' || marcas.join('|') === antes) { if (marcas.join('|') !== antes) { D = await cargarDatos(); dibujar(); } return; }
      try {
        for (let k = 0; k < marcas.length; k++) {
          const it = D[dato].find(x => String(x[clave]) === marcas[k]);
          if (it && it.orden !== k + 1) await escribir(tb, 'update', { orden: k + 1 }, { [clave]: it[clave] });
        }
        toast('Orden guardado.');
      } catch (err) { toast('No se pudo guardar el orden: ' + (err.message || err), true); }
      D = await cargarDatos(); dibujar();
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin); window.addEventListener('blur', fin);
  });

  // Banners: lista con lo básico y ventana para editar cada uno.
  let BN = null; // banner abierto en la ventana
  const fechaCorta = f => f.split('-').reverse().join('/');
  const hoyLocal = () => { const n = new Date(); return new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  function estadoBanner(b) {
    if (!b.activo) return insignia('Oculto', 'no');
    if (b.desde && b.desde > hoyLocal()) return insignia('Programado', 'no');
    if (b.hasta && b.hasta < hoyLocal()) return insignia('Vencido', 'rojo');
    return insignia('Visible');
  }
  const vigencia = b => b.desde && b.hasta ? `${fechaCorta(b.desde)} al ${fechaCorta(b.hasta)}` : b.desde ? `Desde ${fechaCorta(b.desde)}` : b.hasta ? `Hasta ${fechaCorta(b.hasta)}` : 'Siempre';
  function listaBanners(d) {
    const filas = [...d.banners].sort((a, b) => a.orden - b.orden).map(b => `<div class="menu-fila banner-fila" data-mid="${b.id}">
        <span class="arrastre" data-lista="banners" title="Arrastrá para ordenar" aria-label="Arrastrar para ordenar"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg></span>
        <button type="button" class="banner-abrir" data-banner="${b.id}" title="Editar"><img src="${esc(urlImg(b.imagen))}" alt="" loading="lazy">
          <span class="banner-nombre"><b>${esc(b.alt)}</b>${b.imagen_movil ? '' : '<span class="muted">Falta la imagen de celular</span>'}</span>
          <span class="muted banner-vig">${vigencia(b)}</span>${estadoBanner(b)}</button>
        <button type="button" class="btn btn-outline btn-sm" data-banner="${b.id}">Editar</button></div>`).join('');
    return `<div class="barra" style="margin-bottom:12px"><button type="button" class="btn btn-primary" data-banner="nuevo">Subir un banner nuevo</button></div>
      <div class="card menu-lista">${filas || '<p class="vacio">Sin banners.</p>'}</div>`;
  }
  function abrirBanner(id) {
    const b = id ? D.banners.find(x => x.id === id) : null; if (id && !b) return;
    BN = { id: id || null };
    const hueco = (idc, titulo, ayuda, url, clase) => `<div class="field"><span>${titulo}</span>
      <div class="banner-prev ${clase}" id="${idc}-prev">${url ? `<img src="${esc(urlImg(url))}" alt="">` : '<span class="muted">Sin imagen</span>'}</div>
      <input id="${idc}" type="file" class="input sm" style="padding-top:4px" accept="image/webp,image/png,image/jpeg" aria-label="${titulo}"><small class="muted">${ayuda}</small></div>`;
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Banner de la portada</p><h2 style="font-size:18px">${b ? esc(b.alt) : 'Banner nuevo'}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><div class="form">
        ${hueco('bn-pc', 'Imagen de escritorio (1920×750)', 'WebP, PNG o JPG, hasta 3 MB.', b && b.imagen, 'pc')}
        ${hueco('bn-movil', 'Imagen de celular (600×685)', 'Hasta 1,5 MB. En 1200×1370 se ve más nítida.', b && b.imagen_movil, 'movil')}
        <label class="field"><span>Texto alternativo</span><input id="bn-alt" class="input sm" placeholder="Ej.: Nueva colección Ramarim" value="${esc(b ? b.alt : '')}"><small class="muted">Describe la imagen; también es el nombre en la lista.</small></label>
        <label class="field"><span>Enlace al hacer clic</span><input id="bn-href" class="input sm" value="${esc(b ? b.href : 'catalogo.html')}"></label>
        <div class="grid g2"><label class="field"><span>Desde (opcional)</span><input id="bn-desde" type="date" class="input sm" value="${(b && b.desde) || ''}"></label><label class="field"><span>Hasta (opcional)</span><input id="bn-hasta" type="date" class="input sm" value="${(b && b.hasta) || ''}"></label></div>
        <label style="display:flex;align-items:center;gap:10px">${sw('id="bn-activo"', b ? b.activo : true)}<span>Mostrar en la portada</span></label>
      </div></div>
      <div class="modal-pie">${b ? '<button type="button" class="btn btn-ghost" style="margin-right:auto" data-modal="borrar-banner">Eliminar</button>' : ''}<button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="bn-guardar" data-modal="guardar">Guardar</button></div>`;
    for (const idc of ['bn-pc', 'bn-movil']) $(idc).addEventListener('change', e => {
      const f = e.target.files[0]; if (f) $(idc + '-prev').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
    });
    $('modal').classList.remove('hidden'); if (!b) $('bn-alt').focus();
  }
  async function guardarBanner() {
    const btn = $('bn-guardar'); btn.disabled = true;
    const subidas = [];
    try {
      const actual = BN.id ? D.banners.find(x => x.id === BN.id) : null;
      const alt = $('bn-alt').value.trim(), href = $('bn-href').value.trim() || 'catalogo.html';
      const desde = $('bn-desde').value || null, hasta = $('bn-hasta').value || null;
      const pc = $('bn-pc').files[0], movil = $('bn-movil').files[0];
      if (!actual && !pc) throw new Error('Elegí la imagen de escritorio (1920×750).');
      if (!actual && !movil) throw new Error('Elegí la imagen de celular (600×685).');
      if (!alt) throw new Error('Escribí un texto alternativo (describe la imagen).');
      if (!enlaceSeguro(href)) throw new Error('El enlace no es válido: usá una página del sitio o una dirección https://.');
      if (desde && hasta && desde > hasta) throw new Error('La fecha «desde» es posterior a «hasta».');
      const valores = { alt, href, desde, hasta, activo: $('bn-activo').checked };
      if (pc) subidas.push(valores.imagen = await subirImagen(pc, CFG_BANNER));
      if (movil) subidas.push(valores.imagen_movil = await subirImagen(movil, CFG_BANNER_MOVIL));
      if (actual) await escribir('banners', 'update', valores, { id: actual.id });
      else await escribir('banners', 'insert', { ...valores, orden: Math.max(0, ...D.banners.map(x => x.orden)) + 1 });
      subidas.length = 0;
      if (actual && valores.imagen) await delArchivo(actual.imagen);
      if (actual && valores.imagen_movil) await delArchivo(actual.imagen_movil);
      toast('Banner guardado.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) {
      for (const u of subidas) await delArchivo(u);
      toast(msg(e), true); btn.disabled = false;
    }
  }
  async function borrarBanner() {
    const b = BN && D.banners.find(x => x.id === BN.id); if (!b) return;
    if (!confirm('¿Eliminar este banner? Las imágenes subidas se borran también; el historial conserva los datos pero no las imágenes.')) return;
    try {
      await escribir('banners', 'delete', null, { id: b.id }); await delArchivo(b.imagen); await delArchivo(b.imagen_movil);
      toast('Banner eliminado.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) { toast(msg(e), true); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#contenido [data-banner]');
    if (b && D) abrirBanner(Number(b.dataset.banner) || null);
  });

  // Cuadros de «Compra por categoría»: misma lista y ventana que los banners.
  let CU = null; // cuadro abierto en la ventana
  function listaCuadros(d) {
    const { cfg } = mapas(d), fotos = cfg.portada_tiles || {}, enlaces = cfg.portada_enlaces || {};
    const filas = TILES.map(([k, n, med, def]) => `<div class="menu-fila banner-fila">
        <button type="button" class="banner-abrir" data-cuadro="${k}" title="Editar">${fotos[k] ? `<img src="${esc(urlImg(fotos[k]))}" alt="" loading="lazy">` : '<span class="cuadro-vacio"></span>'}
          <span class="banner-nombre"><b>${n}</b><span class="muted">Lleva a: ${esc(enlaces[k] || def)}</span></span>
          ${fotos[k] ? '' : insignia('Sin foto', 'no')}</button>
        <button type="button" class="btn btn-outline btn-sm" data-cuadro="${k}">Editar</button></div>`).join('');
    return `<div class="card menu-lista">${filas}</div>`;
  }
  function abrirCuadro(clave) {
    const t = TILES.find(x => x[0] === clave); if (!t) return;
    const [k, n, med, def] = t, { cfg } = mapas(D), foto = (cfg.portada_tiles || {})[k], enlace = (cfg.portada_enlaces || {})[k] || '';
    CU = { clave: k, quitar: false };
    const sinFoto = '<span class="muted">Sin foto (fondo de color)</span>';
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Cuadro de categoría</p><h2 style="font-size:18px">${n}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><div class="form">
        <div class="field"><span>Foto de fondo (ideal ${med} px)</span>
          <div class="banner-prev cuadro" id="cu-prev">${foto ? `<img src="${esc(urlImg(foto))}" alt="">` : sinFoto}</div>
          <input id="cu-foto" type="file" class="input sm" style="padding-top:4px" accept="image/webp,image/png,image/jpeg" aria-label="Foto de fondo"><small class="muted">WebP, PNG o JPG, hasta 1,5 MB. La web le agrega un degradado oscuro para que el texto se lea.</small>
          <button type="button" class="btn btn-ghost btn-sm" id="cu-quitar" style="margin-top:6px" ${foto ? '' : 'hidden'}>Quitar foto</button></div>
        <label class="field"><span>Lleva a</span><input id="cu-enlace" class="input sm" value="${esc(enlace)}" placeholder="${esc(def)}"><small class="muted">Copiá la dirección de la página a la que querés ir (por ejemplo, el catálogo ya filtrado). Vacío, usa la que se ve en gris.</small></label>
      </div></div>
      <div class="modal-pie"><button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="cu-guardar" data-modal="guardar">Guardar</button></div>`;
    $('cu-foto').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return; CU.quitar = false;
      $('cu-prev').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`; $('cu-quitar').hidden = false;
    });
    $('cu-quitar').addEventListener('click', () => { CU.quitar = true; $('cu-foto').value = ''; $('cu-prev').innerHTML = sinFoto; $('cu-quitar').hidden = true; });
    $('modal').classList.remove('hidden');
  }
  async function guardarCuadro() {
    const btn = $('cu-guardar'); btn.disabled = true;
    let subida = null;
    try {
      const k = CU.clave, cfg = mapas(D).cfg;
      // Se acepta una página de la web o una dirección https; de la web propia se guarda solo la parte final.
      const enlace = $('cu-enlace').value.trim().replace(/^(https?:\/\/)?(www\.)?(lacostasrl\.com\.py|lacostasrl\.vercel\.app|localhost:\d+)\/?/i, '').replace(/^\//, '');
      if (enlace && !enlaceSeguro(enlace)) throw new Error('El enlace no es válido: usá una página del sitio o una dirección https://.');
      const enlaces = Object.assign({}, cfg.portada_enlaces);
      if ((enlaces[k] || '') !== enlace) {
        if (enlace) enlaces[k] = enlace; else delete enlaces[k];
        await guardarConfig('portada_enlaces', enlaces);
      }
      const fotos = Object.assign({}, cfg.portada_tiles), vieja = fotos[k], archivo = $('cu-foto').files[0];
      if (archivo || (CU.quitar && vieja)) {
        if (archivo) fotos[k] = subida = await subirImagen(archivo, CFG_TILE); else delete fotos[k];
        await guardarConfig('portada_tiles', fotos);
        subida = null;
        if (vieja) await delArchivo(vieja);
      }
      toast('Cuadro guardado.'); cerrarMarca(); dibujar();
    } catch (e) {
      if (subida) await delArchivo(subida);
      toast(msg(e), true); btn.disabled = false;
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#contenido [data-cuadro]');
    if (b && D) abrirCuadro(b.dataset.cuadro);
  });

  // Subgrupos: ventana para editar cada uno.
  const SG = { q: '', cat: '' }; // filtros de la lista
  let SB = null; // subgrupo abierto en la ventana
  function abrirSubgrupo(nombre) {
    const s = D.subgrupos.find(x => x.nombre === nombre); if (!s) return;
    SB = { nombre };
    const tipos = [...D.tipos].sort((a, b) => a.orden - b.orden);
    $('modal-cuerpo').innerHTML = `
      <div class="modal-head"><div><p class="muted" style="font-size:12px">Subgrupo</p><h2 style="font-size:18px">${esc(nombre)}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-modal="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="modal-body"><div class="form">
        <label class="field"><span>Categoría</span><select id="sb-cat" class="input">${opciones(D.categorias.map(c => [c.clave, c.etiqueta]), s.categoria)}</select></label>
        <div class="field"><span>Tipos</span><div class="chks">${tipos.map(t => `<label class="chk"><input type="checkbox" name="sb-tipo" value="${esc(t.clave)}" ${D.tipoSub.some(x => x.tipo === t.clave && x.subgrupo === nombre) ? 'checked' : ''}>${esc(t.etiqueta)}</label>`).join('') || '<span class="muted">No hay tipos creados.</span>'}</div></div>
        <label class="field"><span>Nota interna (no se publica)</span><input id="sb-nota" class="input" value="${esc(s.nota || '')}"></label>
        <label style="display:flex;align-items:center;gap:10px">${sw('id="sb-visible"', !s.oculto)}<span>Mostrar sus productos en la web</span></label>
      </div></div>
      <div class="modal-pie"><button type="button" class="btn btn-ghost" data-modal="cerrar">Cancelar</button><button type="button" class="btn btn-primary" id="sb-guardar" data-modal="guardar">Guardar</button></div>`;
    $('modal').classList.remove('hidden');
  }
  async function guardarSubgrupo() {
    const btn = $('sb-guardar'); btn.disabled = true;
    try {
      const nombre = SB.nombre, s = D.subgrupos.find(x => x.nombre === nombre);
      const valores = { categoria: $('sb-cat').value, oculto: !$('sb-visible').checked, nota: $('sb-nota').value.trim() };
      if (valores.categoria !== s.categoria || valores.oculto !== !!s.oculto || valores.nota !== (s.nota || '')) await escribir('subgrupos', 'update', valores, { nombre });
      const quiere = new Set([...document.querySelectorAll('[name=sb-tipo]:checked')].map(x => x.value));
      const tiene = new Set(D.tipoSub.filter(x => x.subgrupo === nombre).map(x => x.tipo));
      for (const tipo of quiere) if (!tiene.has(tipo)) await escribir('tipo_subgrupos', 'insert', { tipo, subgrupo: nombre });
      for (const tipo of tiene) if (!quiere.has(tipo)) await escribir('tipo_subgrupos', 'delete', null, { tipo, subgrupo: nombre });
      toast('Subgrupo guardado.'); cerrarMarca(); D = await cargarDatos(); dibujar();
    } catch (e) {
      toast(msg(e), true); btn.disabled = false;
      D = await cargarDatos(); // por si una parte alcanzó a guardarse
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#contenido [data-subgrupo]');
    if (b && D) abrirSubgrupo(b.dataset.subgrupo);
  });

  function vContacto(d) {
    const { cfg } = mapas(d);
    const wa = (cfg.whatsapp && cfg.whatsapp.numero) || '', tel = (cfg.telefono && cfg.telefono.texto) || '';
    return `<div class="stack">${cabecera('', 'Contacto', 'Números que muestra la web. Los cambios se guardan al instante y se ven en unos minutos.')}
      <div class="card card-p"><div class="grid g2">
        <label class="field"><span>WhatsApp (con código de país, solo dígitos)</span><input class="input sm" data-accion="wa" inputmode="numeric" value="${esc(wa)}" placeholder="595983715488"><small class="muted">Se usa en los botones de WhatsApp, el pie, la cotización y el PDF. Se muestra como ${esc(wa ? fmtWa(wa) : '—')}.</small></label>
        <label class="field"><span>Teléfono fijo (como se muestra)</span><input class="input sm" data-accion="tel" value="${esc(tel)}" placeholder="+595 61 504 285"></label></div></div>
      <p class="muted" style="font-size:12px">Los textos de los mensajes de WhatsApp siguen definidos en la web.</p></div>`;
  }

  const CFG_BANNER = { bucket: 'banners', max: 3 * 1024 * 1024, minAncho: 1200, ratio: [1.8, 3.3], pista: 'Usá al menos 1200 px; ideal 1920×750.', nombre: 'La imagen de escritorio' };
  const CFG_BANNER_MOVIL = { bucket: 'banners', max: 1536 * 1024, minAncho: 600, ratio: [0.75, 1.05], pista: 'La medida es 600×685 px (o 1200×1370).', nombre: 'La imagen de celular' };
  const CFG_LOGO = { bucket: 'marcas', max: 1024 * 1024, minAncho: 150, ratio: [0.3, 6], pista: 'Usá al menos 150 px de ancho.', nombre: 'El logo' };
  const CFG_TILE = { bucket: 'banners', max: 1536 * 1024, minAncho: 600, ratio: [1.2, 4.5], pista: 'Usá al menos 600 px de ancho; ideal 1300×360 para Calzados y 640×360 para el resto.', nombre: 'La imagen' };
  const TILES = [['calzado', 'Calzados', '1300×360', 'catalogo.html?cat=calzado'], ['ropa', 'Ropa', '640×360', 'catalogo.html?cat=ropa'], ['accesorio', 'Accesorios', '640×360', 'catalogo.html?cat=accesorio'], ['femenino', 'Femenino', '640×360', 'catalogo.html?grupo=FEMENINO'], ['masculino', 'Masculino', '640×360', 'catalogo.html?grupo=MASCULINO'], ['infantil', 'Infantil', '640×360', 'catalogo.html?grupo=INFANTIL'], ['deportes', 'Deportes', '640×360', 'catalogo.html?tipo=deportes']];
  const urlImg = u => (/^https?:|^\//.test(u) ? u : '/' + u);
  const delArchivo = async url => { const m = /\/object\/public\/(banners|marcas)\/(.+)$/.exec(url || ''); if (m) await sb.storage.from(m[1]).remove([decodeURIComponent(m[2])]); };
  // Valida (tipo, peso, medidas) y sube al bucket público; devuelve la URL.
  async function subirImagen(file, cfg = CFG_BANNER) {
    if (!/^image\/(webp|png|jpeg)$/.test(file.type)) throw new Error('Usá una imagen WebP, PNG o JPG.');
    if (file.size > cfg.max) throw new Error(`${cfg.nombre} pesa más de ${Math.round(cfg.max / 1048576)} MB. Comprimila y probá de nuevo.`);
    const dim = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok([i.naturalWidth, i.naturalHeight]); }; i.onerror = () => no(new Error('No se pudo leer la imagen.')); i.src = u; });
    if (dim[0] < cfg.minAncho) throw new Error(`${cfg.nombre} es muy chico (${dim[0]} px de ancho). ${cfg.pista}`);
    const ratio = dim[0] / dim[1]; if (ratio < cfg.ratio[0] || ratio > cfg.ratio[1]) throw new Error(`La proporción no sirve (${dim[0]}×${dim[1]}). ${cfg.pista}`);
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
    const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const r = await sb.storage.from(cfg.bucket).upload(ruta, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
    if (r.error) throw r.error;
    return sb.storage.from(cfg.bucket).getPublicUrl(ruta).data.publicUrl;
  }

  // Portada: una pestaña por sección.
  let PT = 'banners';
  const ASA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
  function listaMarcas(d, tb) {
    const dato = LISTAS[tb].dato, filas = [...d[dato]].sort((a, b) => a.orden - b.orden);
    const infoM = Object.fromEntries(d.marcasInfo.map(m => [m.marca.trim().toUpperCase(), m]));
    const usadas = new Set(d[dato].map(x => x.marca.trim().toUpperCase()));
    const opciones = [...new Set(d.marcasApi)].filter(x => !usadas.has(x.trim().toUpperCase()) && !/MUESTRA|\.MP$/i.test(x)).sort((a, b) => a.localeCompare(b));
    const html = filas.map(m => {
      const i = infoM[m.marca.trim().toUpperCase()] || {}, attrs = `data-marca-editar="${esc(m.marca)}" data-en-lista="${tb}"`;
      return `<div class="menu-fila banner-fila" data-mid="${esc(m.marca)}"><span class="arrastre" data-lista="${tb}" title="Arrastrá para ordenar" aria-label="Arrastrar para ordenar">${ASA}</span>
        <button type="button" class="banner-abrir marca" ${attrs} title="Editar">${i.logo ? `<img src="${esc(i.logo)}" alt="" loading="lazy">` : '<span class="logo-vacio"></span>'}
          <span class="banner-nombre"><b>${esc(m.marca)}</b>${i.logo ? '' : '<span class="muted">Sin logo</span>'}</span>
          ${i.oculta ? insignia('Marca inactiva', 'rojo') : m.activo ? insignia('Visible') : insignia('Oculta', 'no')}</button>
        <button type="button" class="btn btn-outline btn-sm" ${attrs}>Editar</button></div>`; }).join('');
    return `<div class="barra" style="margin-bottom:12px"><input id="nm-${tb}" class="input" list="dl-${tb}" placeholder="Agregar marca (elegí o escribí como figura en el sistema)" style="max-width:380px"><datalist id="dl-${tb}">${opciones.map(x => `<option value="${esc(x)}">`).join('')}</datalist><button class="btn btn-primary" data-acc="alta-marca" data-lista="${tb}">Agregar marca</button></div>
      <div class="card menu-lista" data-lista="${tb}">${html || '<p class="vacio">Sin marcas.</p>'}</div>`;
  }
  function vPortada(d) {
    const pestanas = [
      ['banners', 'Banners', 'Arrastrá el asa para cambiar el orden. Tocá un banner para editarlo: imágenes, enlace, fechas y si se muestra.', () => listaBanners(d)],
      ['cuadros', 'Cuadros de categorías', 'Los cuadros de «Compra por categoría». Tocá uno para cambiar su foto o a dónde lleva.', () => listaCuadros(d)],
      ['marcas_grilla', 'Nuestras marcas', 'Los cuadros con logos de la portada y de /empresa. La cinta de logos bajo el banner se maneja en Marcas.', () => listaMarcas(d, 'marcas_grilla')]];
    const [, , nota, cuerpo] = pestanas.find(p => p[0] === PT) || pestanas[0];
    return `<div class="stack">${cabecera('', 'Portada', 'Las secciones de la página de inicio. Los cambios se ven en la web en unos minutos.')}
      <div class="tabs pagina" role="tablist">${pestanas.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === PT}" class="tab ${k === PT ? 'on' : ''}" data-ptab="${k}">${n}</button>`).join('')}</div>
      <section><p class="muted" style="margin-bottom:12px">${nota}</p>${cuerpo()}</section></div>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('#contenido [data-ptab]'); if (!t || !D) return;
    PT = t.dataset.ptab; dibujar();
    // En el celular las pestañas se desplazan: dejar a la vista la elegida.
    const tab = document.querySelector('#contenido .tab.on'); if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - tab.parentElement.offsetLeft - 24;
  });

  function vHistorial(d) {
    const filas = d.hist.map(h => {
      const { quePk, det } = resumenFila(h);
      const puede = PK[h.tabla] && h.tabla !== 'admins';
      return [esc(new Date(h.fecha).toLocaleString('es-PY')), esc(h.usuario || ''), `${esc(NOMBRE_T[h.tabla] || h.tabla)}<br><b>${esc(quePk)}</b>`, insignia(h.accion === 'UPDATE' ? 'Cambio' : h.accion === 'INSERT' ? 'Alta' : 'Baja', h.accion === 'DELETE' ? 'rojo' : 'no'), det, puede ? `<button class="btn btn-outline btn-sm" data-acc="restaurar" data-id="${h.id}">Restaurar</button>` : ''];
    });
    return `<div class="stack">${cabecera('', 'Historial', 'Últimos 100 cambios. «Restaurar» deshace ese cambio y queda registrado como uno nuevo.')}
      ${tabla(['Fecha', 'Quién', 'Qué', 'Tipo', 'Detalle', ''], filas, 'Todavía no hay cambios registrados.')}</div>`;
  }

  // ---- Analytics: lo que hace la gente en la web (eventos propios; ver docs/analytics.sql) ----
  const AN = { tab: 'resumen', rango: '7', desde: '', hasta: '', bots: false, internos: false, datos: null };
  const DIAS_SEM = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const ymd = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  const inicioDia = (f, mas = 0) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + mas);
  function rangoAN() {
    const hoy = inicioDia(new Date());
    if (AN.rango === 'custom' && AN.desde && AN.hasta) { const [a, b, c] = AN.desde.split('-'), [x, y, z] = AN.hasta.split('-'); return [new Date(+a, b - 1, +c), new Date(+x, y - 1, +z + 1)]; }
    if (AN.rango === 'hoy') return [hoy, inicioDia(hoy, 1)];
    const n = +AN.rango || 7; return [inicioDia(hoy, -(n - 1)), inicioDia(hoy, 1)];
  }
  function vAnalytics() {
    const op = (v, t) => `<option value="${v}" ${AN.rango === v ? 'selected' : ''}>${t}</option>`;
    const interno = localStorage.getItem('lc_interno') === '1';
    return `<div class="stack">${cabecera('', 'Analytics', 'Qué se ve, qué se cotiza y qué se busca en la web. Los datos empiezan a contarse desde que se activó.')}
      <div class="card card-p"><div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end">
        <label class="field" style="margin:0"><span>Período</span><select id="an-rango" class="input" style="width:auto">${op('hoy', 'Hoy')}${op('7', 'Últimos 7 días')}${op('30', 'Últimos 30 días')}${op('90', 'Últimos 90 días')}${op('365', 'Último año')}${op('custom', 'Personalizado…')}</select></label>
        <span id="an-custom" style="display:${AN.rango === 'custom' ? 'flex' : 'none'};gap:8px;align-items:flex-end"><label class="field" style="margin:0"><span>Desde</span><input id="an-desde" type="date" class="input" value="${AN.desde}"></label><label class="field" style="margin:0"><span>Hasta</span><input id="an-hasta" type="date" class="input" value="${AN.hasta}"></label></span>
        <label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="an-bots" ${AN.bots ? 'checked' : ''}> Incluir robots</label>
        <label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="an-int" ${AN.internos ? 'checked' : ''}> Incluir visitas internas</label>
        <button id="an-act" type="button" class="btn btn-outline">Actualizar</button>
      </div>
      <p class="muted" style="font-size:12px;margin-top:12px">Este navegador está <b>${interno ? 'marcado como interno' : 'contado como visitante'}</b>. <a href="#" id="an-marcar">${interno ? 'Quitar la marca' : 'Marcar este equipo como interno'}</a>. Para los celulares de los vendedores: que abran una vez <b>${location.origin}/?interno=1</b> (y <b>?interno=0</b> para quitarla).</p></div>
      <div id="an-res"><p class="vacio">Cargando…</p></div></div>`;
  }
  async function cargarAnalytics() {
    const res = $('an-res'); if (!res) return;
    const [d, h] = rangoAN();
    if (!(h > d)) { res.innerHTML = '<p class="vacio">Elegí un rango de fechas válido.</p>'; return; }
    res.innerHTML = '<p class="vacio">Cargando…</p>';
    const r = await sb.rpc('analytics', { p_desde: d.toISOString(), p_hasta: h.toISOString(), p_bots: AN.bots, p_internos: AN.internos });
    if (r.error) { res.innerHTML = `<div class="alerta">No se pudo leer Analytics: ${esc(msg(r.error))}${/analytics|does not exist|schema cache/i.test(msg(r.error)) ? '. Falta ejecutar docs/analytics.sql en Supabase.' : ''}</div>`; return; }
    AN.datos = r.data; AN.rangoVisto = [d, h];
    res.innerHTML = pintarAnalytics(r.data, d, h);
  }
  const delta = (a, b) => b ? `${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}% vs. período anterior` : (a ? 'Sin datos del período anterior' : '');
  const pct = (n, t) => t ? Math.round(n / t * 100) + '%' : '0%';
  function barras(items, etiqueta, alto = 90) {
    const max = Math.max(1, ...items.map(i => i.v));
    return `<div style="display:flex;align-items:flex-end;gap:${items.length > 40 ? 1 : 3}px;height:${alto}px">${items.map(i => `<div title="${esc(i.t)}" style="flex:1;min-width:1px;background:var(--primary);opacity:${i.v ? 1 : .15};border-radius:2px 2px 0 0;height:${Math.max(i.v ? 3 : 2, i.v / max * 100)}%"></div>`).join('')}</div>
      ${etiqueta ? `<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted-foreground);margin-top:4px">${etiqueta}</div>` : ''}`;
  }
  const csvBtn = k => `<button type="button" class="btn btn-ghost btn-sm" data-csv="${k}">Exportar CSV</button>`;
  const bloque = (titulo, nota, cuerpo, csv) => `<section><div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><div><h2>${titulo}</h2>${nota ? `<p>${nota}</p>` : ''}</div>${csv ? csvBtn(csv) : ''}</div>${cuerpo}</section>`;
  const linkProd = p => `<a href="producto.html?cod=${encodeURIComponent(p.producto)}" target="_blank" rel="noopener"><b>${esc(p.producto)}</b></a> <span class="muted">${/^(calzado|ropa|accesorio|deporte)s?$/i.test(p.nombre || '') ? '' : esc(p.nombre || '')}</span>`;
  function pintarAnalytics(x, d, h) {
    const t = x.totales.actual, p = x.totales.anterior;
    const kpi = [['Visitantes únicos', 'visitantes'], ['Sesiones', 'sesiones'], ['Páginas vistas', 'paginas'], ['Productos vistos', 'vistas_producto'], ['Agregados a cotizar', 'cotizaciones'], ['Cotizaciones enviadas', 'envios'], ['Clics en WhatsApp', 'wa'], ['Búsquedas', 'busquedas']];
    // Días completos (con ceros) para el gráfico.
    const porDia = Object.fromEntries(x.dias.map(r => [r.d, r])), serie = [];
    for (let f = new Date(d); f < h; f = inicioDia(f, 1)) { const r = porDia[ymd(f)]; serie.push({ v: r ? r.sesiones : 0, t: `${f.toLocaleDateString('es-PY')}: ${r ? r.sesiones : 0} sesiones, ${r ? r.visitantes : 0} visitantes, ${r ? r.paginas : 0} páginas` }); }
    const horas = Array.from({ length: 24 }, (_, i) => { const r = x.horas.find(q => q.h === i); return { v: r ? r.n : 0, t: `${i}:00 — ${r ? r.n : 0} páginas vistas` }; });
    const sem = Array.from({ length: 7 }, (_, i) => { const r = x.semana.find(q => q.dow === i); return { v: r ? r.n : 0, t: `${DIAS_SEM[i]}: ${r ? r.n : 0} páginas vistas` }; });
    const totalOrigen = x.origen.reduce((s, r) => s + r.n, 0), totalDisp = x.dispositivo.reduce((s, r) => s + r.n, 0), totalWa = x.wa.reduce((s, r) => s + r.n, 0);
    // En empate va primero lo más reciente.
    const reciente = (a, b, k) => String(b[k] || '').localeCompare(String(a[k] || ''));
    const masVistos = [...x.productos].sort((a, b) => b.vistas - a.vistas || reciente(a, b, 'ultima')).filter(r => r.vistas).slice(0, 20);
    const masCotiz = [...x.productos].sort((a, b) => b.cotizados - a.cotizados || reciente(a, b, 'ultima_cotizacion')).filter(r => r.cotizados).slice(0, 20);
    const sinCotiz = x.productos.filter(r => r.vistas >= 3 && !r.cotizados).slice(0, 20);
    const sinRes = x.busquedas.filter(r => r.sin).sort((a, b) => b.sin - a.sin).slice(0, 30);
    const filtrosPor = dim => x.filtros.filter(f => f.dim === dim);
    AN.csv = {
      productos: [['Código', 'Producto', 'Marca', 'Vistas', 'Cotizados', 'Enviados'], ...x.productos.map(r => [r.producto, r.nombre, r.marca, r.vistas, r.cotizados, r.enviados])],
      busquedas: [['Búsqueda', 'Veces', 'Sin resultados'], ...x.busquedas.map(r => [r.termino, r.n, r.sin])],
      marcas: [['Marca', 'Vistas', 'Cotizados'], ...x.marcas.map(r => [r.marca, r.vistas, r.cotizados])],
      filtros: [['Filtro', 'Valor', 'Veces'], ...x.filtros.map(r => [r.dim, r.valor, r.n])],
      origen: [['Origen', 'Sesiones'], ...x.origen.map(r => [r.origen, r.n])],
      paginas: [['Página', 'Vistas', 'Visitantes'], ...x.paginas.map(r => [r.pagina, r.n, r.visitantes])],
      dias: [['Día', 'Sesiones', 'Visitantes', 'Páginas'], ...x.dias.map(r => [r.d, r.sesiones, r.visitantes, r.paginas])],
    };
    const prod = (lista, cols) => tabla([{ t: 'Producto' }, ...cols.map(c => ({ t: c[0], d: 1 }))], lista.map(r => [linkProd(r) + (r.marca ? ` · <span class="muted">${esc(r.marca)}</span>` : ''), ...cols.map(c => num(r[c[1]]))]), 'Todavía no hay datos en este período.');
    // Una pestaña por tema; cambiar de pestaña no vuelve a pedir los datos.
    const partes = {
      resumen: () => `
      <div class="grid g4">${kpi.map(([n, k]) => `<div class="card card-p stat"><p class="t">${n}</p><p class="v">${num(t[k])}</p><p class="n">${delta(t[k], p[k])}</p></div>`).join('')}</div>
      ${bloque('Sesiones por día', 'Cada barra es un día; pasá el mouse para ver el detalle.', `<div class="card card-p">${barras(serie, `<span>${d.toLocaleDateString('es-PY')}</span><span>${inicioDia(h, -1).toLocaleDateString('es-PY')}</span>`, 110)}</div>`, 'dias')}
      <div class="grid g2 an-par">
        ${bloque('Horas de mayor actividad', 'Páginas vistas por hora del día (hora de Paraguay).', `<div class="card card-p">${barras(horas, '<span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span>')}</div>`)}
        ${bloque('Días de la semana', 'Páginas vistas por día.', `<div class="card card-p">${barras(sem, DIAS_SEM.map(s => `<span>${s}</span>`).join(''))}</div>`)}
      </div>`,
      productos: () => `
      <div class="grid g2 an-par">
        ${bloque('Productos más vistos', 'Fichas abiertas. Tocá el código para ver el producto en la web.', prod(masVistos, [['Vistas', 'vistas'], ['Cotizados', 'cotizados']]), 'productos')}
        ${bloque('Productos más cotizados', 'Los que más se agregan a la cotización; «Enviados» es cuántas veces terminaron en un PDF.', prod(masCotiz, [['Agregados', 'cotizados'], ['Enviados', 'enviados']]))}
      </div>
      ${bloque('Vistos pero nunca cotizados', 'Con 3 vistas o más y ninguna cotización: revisá foto, precio o stock.', prod(sinCotiz, [['Vistas', 'vistas']]))}
      <div class="grid g2 an-par">
        ${bloque('Marcas más vistas', 'Fichas abiertas y agregados a cotizar, por marca.', tabla([{ t: 'Marca' }, { t: 'Vistas', d: 1 }, { t: 'Cotizados', d: 1 }], x.marcas.slice(0, 20).map(r => [esc(r.marca), num(r.vistas), num(r.cotizados)]), 'Todavía no hay datos.'), 'marcas')}
        ${bloque('Categorías más vistas', 'Fichas abiertas, por categoría.', tabla([{ t: 'Categoría' }, { t: 'Vistas', d: 1 }], x.categorias.map(r => [esc(r.categoria), num(r.vistas)]), 'Todavía no hay datos.'))}
      </div>`,
      busquedas: () => `
      <div class="grid g2 an-par">
        ${bloque('Qué se busca', 'Lo que la gente escribe en el buscador.', tabla([{ t: 'Búsqueda' }, { t: 'Veces', d: 1 }], x.busquedas.slice(0, 30).map(r => [esc(r.termino), num(r.n)]), 'Todavía no hay búsquedas.'), 'busquedas')}
        ${bloque('Búsquedas sin resultados', 'Lo que buscan y no encuentran: pistas de productos o marcas que faltan.', tabla([{ t: 'Búsqueda' }, { t: 'Veces', d: 1 }, { t: '', d: 1 }], sinRes.map(r => [esc(r.termino), num(r.sin), sinonimos(D).some(x => x.de === r.termino.trim().toLowerCase()) ? grisSi('Con sinónimo') : `<button type="button" class="btn btn-outline btn-sm" data-sin-nuevo="${esc(r.termino)}">Sinónimo</button>`]), 'Ninguna búsqueda quedó sin resultados.'))}
      </div>
      ${bloque('Filtros más usados', 'Cuántas veces se armó un listado con ese filtro (incluye entrar por el menú).', `<div class="grid g3">${['categoría', 'grupo', 'marca'].map(dim => `<div>${tabla([{ t: dim.charAt(0).toUpperCase() + dim.slice(1) }, { t: 'Veces', d: 1 }], filtrosPor(dim).slice(0, 10).map(r => [esc(r.valor), num(r.n)]), 'Sin datos.')}</div>`).join('')}</div>${filtrosPor('tipo').length ? `<div style="margin-top:14px">${tabla([{ t: 'Tipo' }, { t: 'Veces', d: 1 }], filtrosPor('tipo').slice(0, 10).map(r => [esc(r.valor), num(r.n)]))}</div>` : ''}`, 'filtros')}`,
      visitantes: () => `
      <div class="grid g3 an-par">
        ${bloque('De dónde llegan', 'Sesiones por origen.', tabla([{ t: 'Origen' }, { t: 'Sesiones', d: 1 }, { t: '%', d: 1 }], x.origen.map(r => [esc(r.origen), num(r.n), pct(r.n, totalOrigen)]), 'Sin datos.'), 'origen')}
        ${bloque('Dispositivo', 'Sesiones por tipo de equipo.', tabla([{ t: 'Tipo' }, { t: 'Sesiones', d: 1 }, { t: '%', d: 1 }], x.dispositivo.map(r => [esc({ movil: 'Celular', pc: 'Computadora', tablet: 'Tablet' }[r.dispositivo] || r.dispositivo), num(r.n), pct(r.n, totalDisp)]), 'Sin datos.'))}
        ${bloque('Clics en WhatsApp', 'Desde qué botón.', tabla([{ t: 'Botón' }, { t: 'Clics', d: 1 }, { t: '%', d: 1 }], x.wa.map(r => [esc(r.lugar), num(r.n), pct(r.n, totalWa)]), 'Sin clics.'))}
      </div>
      ${bloque('Páginas más visitadas', 'Cuántas veces se abrió cada página.', tabla([{ t: 'Página' }, { t: 'Vistas', d: 1 }, { t: 'Visitantes', d: 1 }], x.paginas.map(r => [esc(r.pagina || ''), num(r.n), num(r.visitantes)]), 'Sin datos.'), 'paginas')}`,
    };
    const tab = partes[AN.tab] ? AN.tab : 'resumen';
    const pestanas = [['resumen', 'Resumen'], ['productos', 'Productos'], ['busquedas', 'Búsquedas'], ['visitantes', 'Visitantes']];
    return `<div class="stack">
      <div class="tabs pagina" role="tablist">${pestanas.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="tab ${k === tab ? 'on' : ''}" data-antab="${k}">${n}</button>`).join('')}</div>
      ${partes[tab]()}
    </div>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('#an-res [data-antab]'); if (!t || !AN.datos) return;
    AN.tab = t.dataset.antab;
    $('an-res').innerHTML = pintarAnalytics(AN.datos, ...AN.rangoVisto);
  });
  function iniciarAnalytics() {
    $('an-rango').addEventListener('change', e => { AN.rango = e.target.value; $('an-custom').style.display = AN.rango === 'custom' ? 'flex' : 'none'; if (AN.rango !== 'custom') cargarAnalytics(); });
    ['an-desde', 'an-hasta'].forEach(i => $(i).addEventListener('change', e => { AN[i === 'an-desde' ? 'desde' : 'hasta'] = e.target.value; if (AN.desde && AN.hasta) cargarAnalytics(); }));
    $('an-bots').addEventListener('change', e => { AN.bots = e.target.checked; cargarAnalytics(); });
    $('an-int').addEventListener('change', e => { AN.internos = e.target.checked; cargarAnalytics(); });
    $('an-act').addEventListener('click', cargarAnalytics);
    $('an-marcar').addEventListener('click', e => { e.preventDefault(); localStorage.getItem('lc_interno') === '1' ? localStorage.removeItem('lc_interno') : localStorage.setItem('lc_interno', '1'); dibujar(); });
    cargarAnalytics();
  }
  // Exportar a CSV (separado por «;» y con BOM para que Excel en español lo abra bien).
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-csv]'); if (!b || !AN.csv || !AN.csv[b.dataset.csv]) return;
    const celda = v => { v = v == null ? '' : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const txt = '﻿' + AN.csv[b.dataset.csv].map(f => f.map(celda).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = `analytics-${b.dataset.csv}-${ymd(new Date())}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });

  // ---- Auditoría: cuenta productos y colores según las reglas vigentes ----
  async function auditar(d) {
    const { cfg, minStock } = (m => ({ cfg: m.cfg, minStock: m.minStock }))(mapas(d));
    const btn = $('auditar'), est = $('auditar-estado'), res = $('auditoria-res');
    btn.disabled = true; res.innerHTML = '';
    const ocultos = new Set(d.subgrupos.filter(s => s.oculto).map(s => s.nombre.trim().toUpperCase()));
    const catDeSub = Object.fromEntries(d.subgrupos.map(s => [s.nombre.trim().toUpperCase(), s.categoria]));
    const minDe = cat => minStock[cat] != null ? minStock[cat] : (minStock['*'] != null ? minStock['*'] : 4);
    const sinFoto = cfg.ocultar_sin_foto !== false;
    const filas = {}, tot = { prod: 0, col: 0, vis: 0, stock: 0, foto: 0, sub: 0 };
    try {
      let pagina = 1, total = 1;
      while (pagina <= total) {
        est.textContent = `Leyendo productos… página ${pagina} de ${total === 1 && pagina === 1 ? '?' : total}`;
        const r = await rpc('page', { p_page: pagina, p_size: 100 });
        total = r.total_pages || 1;
        for (const it of r.items) {
          const sub = (it.subgrupo || '').trim().toUpperCase();
          const cat = catDeSub[sub] || catDe(sub);
          const f = filas[sub] = filas[sub] || { sub: it.subgrupo, cat, prod: 0, col: 0, vis: 0, stock: 0, foto: 0, sub_oculto: ocultos.has(sub) };
          f.prod++; tot.prod++;
          for (const c of it.colores || []) {
            if (!(c.totalStock > 0)) continue;
            f.col++; tot.col++;
            if (f.sub_oculto) { tot.sub++; continue; }
            if (c.totalStock < minDe(cat)) { f.stock++; tot.stock++; continue; }
            if (sinFoto && !c.imgId) { f.foto++; tot.foto++; continue; }
            f.vis++; tot.vis++;
          }
        }
        pagina++;
      }
    } catch (e) { est.textContent = ''; btn.disabled = false; return aviso('No se pudo recorrer el catálogo: ' + msg(e), 'error'); }
    est.textContent = ''; btn.disabled = false;
    const lista = Object.values(filas).sort((a, b) => b.col - a.col);
    const caja = (t, v, sub) => `<div class="card card-p stat"><p class="t">${t}</p><p class="v">${num(v)}</p><p class="n">${sub}</p></div>`;
    res.innerHTML = `<div class="grid g5" style="margin-top:16px">
      ${caja('Productos', tot.prod, 'en la API')}${caja('Colores con stock', tot.col, 'tarjetas posibles')}${caja('Se muestran', tot.vis, 'visibles en la web')}
      ${caja('Ocultos por stock', tot.stock, 'menos del mínimo')}${caja('Ocultos sin foto', tot.foto, 'por subgrupo oculto: ' + num(tot.sub))}</div>
      <div style="margin-top:16px">${tabla(['Subgrupo', 'Categoría', { t: 'Productos', d: 1 }, { t: 'Colores', d: 1 }, { t: 'Se muestran', d: 1 }, { t: 'Stock bajo', d: 1 }, { t: 'Sin foto', d: 1 }],
        lista.map(f => [`<b>${esc(f.sub || '(sin subgrupo)')}</b>${f.sub_oculto ? ' ' + insignia('Oculto', 'rojo') : ''}`, esc(f.cat), f.prod, f.col, f.vis, f.stock, f.foto]))}</div>
      <p class="tabla-pie">Un color cuenta como «con stock» si tiene al menos 1 unidad. «Stock bajo» y «Sin foto» son los colores que esas reglas dejan fuera.</p>`;
  }

  // Cambios de sesión (por ejemplo, otra pestaña cerró sesión)
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { D = null; ver('v-login'); } });
  entrar();
})();
